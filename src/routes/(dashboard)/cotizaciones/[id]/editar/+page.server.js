import { error, fail, redirect } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { cotizacionSchema, zodErrorsToObject } from '#lib/validations/cotizacion.js';
import { MSG_ERROR_CORREO, sendEmail } from '#lib/email.js';
import { templateCotizacionEnviada } from '#lib/emailTemplates.js';
import { nombreUsuarioActual, notaConAutor } from '#lib/auth/usuarioActual.js';
import { urlVerCotizacion } from '#lib/cotizacion/enlacePublico.js';

const IVA_TASA = 0.16;

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

/** @param {Date} d */
function toDateInput(d) {
	return d.toISOString().slice(0, 10);
}

export async function load({ params }) {
	const [cotizacion, clientes] = await Promise.all([
		prisma.cotizacion.findUnique({
			where: { id: params.id },
			include: { conceptos: true }
		}),
		prisma.cliente.findMany({
			where: { activo: true },
			orderBy: { nombre: 'asc' }
		})
	]);

	if (!cotizacion) throw error(404, 'Cotización no encontrada');
	if (cotizacion.estado !== 'BORRADOR') {
		throw redirect(303, `/cotizaciones/${params.id}`);
	}

	return {
		cotizacion: {
			id: cotizacion.id,
			numero: cotizacion.numero,
			clienteId: cotizacion.clienteId,
			fecha: toDateInput(cotizacion.fecha),
			vencimiento: cotizacion.vencimiento ? toDateInput(cotizacion.vencimiento) : '',
			fechaInicioEstimada: cotizacion.fechaInicioEstimada
				? toDateInput(cotizacion.fechaInicioEstimada)
				: '',
			notas: cotizacion.notas ?? '',
			conceptos: cotizacion.conceptos.map((c) => ({
				descripcion: c.descripcion,
				cantidad: toNumber(c.cantidad),
				precioUnitario: toNumber(c.precioUnitario)
			}))
		},
		clientes: clientes.map((c) => ({
			id: c.id,
			nombre: c.nombre,
			empresa: c.empresa
		}))
	};
}

export const actions = {
	guardar: async ({ request, params, locals, url }) => {
		const existente = await prisma.cotizacion.findUnique({ where: { id: params.id } });
		if (!existente) return fail(404, { errors: { _form: 'Cotización no encontrada' } });
		if (existente.estado !== 'BORRADOR') {
			return fail(400, {
				errors: { _form: 'Solo se pueden editar cotizaciones en BORRADOR' }
			});
		}

		const formData = await request.formData();
		const intent = String(formData.get('intent') ?? 'borrador');
		const clienteId = String(formData.get('clienteId') ?? '');
		const fecha = String(formData.get('fecha') ?? '');
		const vencimiento = String(formData.get('vencimiento') ?? '');
		const fechaInicioEstimada = String(formData.get('fechaInicioEstimada') ?? '');
		const notas = String(formData.get('notas') ?? '');
		const autor = await nombreUsuarioActual(locals);

		let conceptosRaw = [];
		try {
			conceptosRaw = JSON.parse(String(formData.get('conceptos') ?? '[]'));
		} catch {
			return fail(400, {
				errors: { conceptos: 'Conceptos inválidos' },
				values: { clienteId, fecha, vencimiento, fechaInicioEstimada, notas, intent }
			});
		}

		const conceptos = conceptosRaw.map((c) => ({
			descripcion: String(c.descripcion ?? ''),
			cantidad: Number(c.cantidad ?? 0),
			precioUnitario: Number(c.precioUnitario ?? c.precio ?? 0)
		}));

		const parsed = cotizacionSchema.safeParse({
			clienteId,
			fecha,
			vencimiento,
			fechaInicioEstimada,
			notas,
			conceptos,
			intent: intent === 'enviar' ? 'enviar' : 'borrador'
		});

		if (!parsed.success) {
			return fail(400, {
				errors: zodErrorsToObject(parsed.error),
				values: {
					clienteId,
					fecha,
					vencimiento,
					fechaInicioEstimada,
					notas,
					intent,
					conceptos
				}
			});
		}

		const data = parsed.data;
		const estado = data.intent === 'enviar' ? 'ENVIADA' : 'BORRADOR';

		const lineas = data.conceptos.map((c) => {
			const subtotal = Number((c.cantidad * c.precioUnitario).toFixed(2));
			return { ...c, subtotal };
		});
		const subtotal = Number(lineas.reduce((acc, l) => acc + l.subtotal, 0).toFixed(2));
		const iva = Number((subtotal * IVA_TASA).toFixed(2));
		const total = Number((subtotal + iva).toFixed(2));

		let cotizacion;
		try {
			cotizacion = await prisma.$transaction(async (tx) => {
				await tx.concepto.deleteMany({ where: { cotizacionId: params.id } });

				const actualizada = await tx.cotizacion.update({
					where: { id: params.id },
					data: {
						clienteId: data.clienteId,
						estado,
						fecha: new Date(data.fecha),
						vencimiento: new Date(data.vencimiento),
						fechaInicioEstimada: new Date(data.fechaInicioEstimada),
						subtotal,
						iva,
						total,
						notas: data.notas,
						conceptos: {
							create: lineas.map((l) => ({
								descripcion: l.descripcion,
								cantidad: l.cantidad,
								precioUnitario: l.precioUnitario,
								subtotal: l.subtotal
							}))
						}
					},
					include: { cliente: true, conceptos: true }
				});

				if (estado === 'ENVIADA') {
					await tx.historialCot.create({
						data: {
							cotizacionId: params.id,
							estadoAnterior: 'BORRADOR',
							estadoNuevo: 'ENVIADA',
							nota: notaConAutor('Enviada al cliente desde edición de borrador', autor)
						}
					});
				} else {
					await tx.historialCot.create({
						data: {
							cotizacionId: params.id,
							estadoAnterior: 'BORRADOR',
							estadoNuevo: 'BORRADOR',
							nota: notaConAutor('Borrador actualizado', autor)
						}
					});
				}

				return actualizada;
			});
		} catch (err) {
			console.error('[cotizaciones] editar', err);
			return fail(500, {
				errors: { _form: 'No se pudo actualizar la cotización' },
				values: {
					clienteId,
					fecha,
					vencimiento,
					fechaInicioEstimada,
					notas,
					intent,
					conceptos
				}
			});
		}

		if (estado === 'ENVIADA' && cotizacion.cliente) {
			const html = templateCotizacionEnviada({
				cliente: { nombre: cotizacion.cliente.nombre },
				cotizacion: {
					numero: cotizacion.numero,
					subtotal,
					iva,
					total,
					vencimiento: data.vencimiento || null,
					notas: data.notas
				},
				conceptos: lineas,
				contactoEmail: process.env.FROM_EMAIL || null,
				verUrl: urlVerCotizacion(cotizacion.id, url)
			});

			const { ok, error: emailError } = await sendEmail({
				to: cotizacion.cliente.correo,
				subject: `Cotización ${cotizacion.numero} — ${total} MXN`,
				html
			});

			const historial = await prisma.historialCot.findFirst({
				where: { cotizacionId: cotizacion.id },
				orderBy: { creadoEn: 'desc' }
			});

			if (!ok) {
				console.error('[cotizaciones] correo ENVIADA (editar) falló:', emailError);
				await prisma.$transaction(async (tx) => {
					await tx.cotizacion.update({
						where: { id: cotizacion.id },
						data: { estado: 'BORRADOR' }
					});
					if (historial) {
						await tx.historialCot.update({
							where: { id: historial.id },
							data: {
								estadoNuevo: 'BORRADOR',
								nota: notaConAutor(MSG_ERROR_CORREO, autor)
							}
						});
					}
				});
				throw redirect(303, `/cotizaciones/${params.id}?aviso=correo`);
			}

			if (historial) {
				await prisma.historialCot.update({
					where: { id: historial.id },
					data: {
						nota: notaConAutor(
							`Correo enviado a ${cotizacion.cliente.correo}`,
							autor
						)
					}
				});
			}
		}

		throw redirect(303, `/cotizaciones/${params.id}`);
	}
};

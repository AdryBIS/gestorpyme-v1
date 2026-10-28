import { fail, redirect } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { siguienteNumeroCotizacion } from '#lib/cotizacion/numero.js';
import { cotizacionSchema, zodErrorsToObject } from '#lib/validations/cotizacion.js';
import { MSG_ERROR_CORREO, sendEmail } from '#lib/email.js';
import { templateCotizacionEnviada } from '#lib/emailTemplates.js';
import { nombreUsuarioActual, notaConAutor } from '#lib/auth/usuarioActual.js';
import { urlVerCotizacion } from '#lib/cotizacion/enlacePublico.js';

const IVA_TASA = 0.16;

export async function load({ url }) {
	const [clientes, numero] = await Promise.all([
		prisma.cliente.findMany({
			where: { activo: true },
			orderBy: { nombre: 'asc' }
		}),
		siguienteNumeroCotizacion()
	]);

	const hoy = new Date().toISOString().slice(0, 10);
	const clienteIdParam = url.searchParams.get('clienteId') ?? '';
	const clientePreseleccionado = clientes.some((c) => c.id === clienteIdParam)
		? clienteIdParam
		: '';

	return {
		numero,
		clientePreseleccionado,
		clientes: clientes.map((c) => ({
			id: c.id,
			nombre: c.nombre,
			empresa: c.empresa,
			correo: c.correo
		})),
		defaults: {
			fecha: hoy,
			vencimiento: '',
			fechaInicioEstimada: ''
		}
	};
}

export const actions = {
	guardar: async ({ request, locals, url }) => {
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
				values: { clienteId, fecha, vencimiento, fechaInicioEstimada, notas, intent, conceptos }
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

		const numero = await siguienteNumeroCotizacion();

		let cotizacion;
		try {
			cotizacion = await prisma.$transaction(async (tx) => {
				const creada = await tx.cotizacion.create({
					data: {
						numero,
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

				await tx.historialCot.create({
					data: {
						cotizacionId: creada.id,
						estadoAnterior: null,
						estadoNuevo: estado,
						nota: notaConAutor(
							data.intent === 'enviar' ? 'Cotización enviada al crear' : 'Borrador creado',
							autor
						)
					}
				});

				return creada;
			});
		} catch (err) {
			console.error('[cotizaciones] guardar', err);
			return fail(500, {
				errors: { _form: 'No se pudo guardar la cotización' },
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
				console.error('[cotizaciones] correo ENVIADA falló:', emailError);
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
				throw redirect(303, `/cotizaciones/${cotizacion.id}?aviso=correo`);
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

		throw redirect(303, `/cotizaciones/${cotizacion.id}`);
	}
};

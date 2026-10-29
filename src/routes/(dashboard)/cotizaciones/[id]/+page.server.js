import { error, fail } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import {
	puedeTransicionar,
	puedeRegistrarPago,
	estaLiquidada
} from '#lib/cotizacion/estados.js';
import { pagoSchema, zodErrorsToObject } from '#lib/validations/cotizacion.js';
import { MSG_ERROR_CORREO, sendEmail } from '#lib/email.js';
import {
	templateCotizacionEnviada,
	templateCotizacionAprobada
} from '#lib/emailTemplates.js';
import { nombreUsuarioActual, notaConAutor } from '#lib/auth/usuarioActual.js';
import { urlVerCotizacion } from '#lib/cotizacion/enlacePublico.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

/**
 * @param {string} cotizacionId
 */
async function sumaPagos(cotizacionId) {
	const agg = await prisma.pago.aggregate({
		where: { cotizacionId },
		_sum: { monto: true }
	});
	return toNumber(agg._sum.monto);
}

export async function load({ params, depends, url }) {
	depends('app:cotizacion:' + params.id);

	const cotizacion = await prisma.cotizacion.findUnique({
		where: { id: params.id },
		include: {
			cliente: true,
			conceptos: true,
			pagos: { orderBy: { fecha: 'desc' } },
			historial: { orderBy: { creadoEn: 'desc' } }
		}
	});

	if (!cotizacion) throw error(404, 'Cotización no encontrada');

	const total = toNumber(cotizacion.total);
	const pagado = cotizacion.pagos.reduce((acc, p) => acc + toNumber(p.monto), 0);
	const pendiente = Math.max(0, total - pagado);
	const avisoCorreo = url.searchParams.get('aviso') === 'correo';

	return {
		avisoCorreo,
		cotizacion: {
			id: cotizacion.id,
			numero: cotizacion.numero,
			estado: cotizacion.estado,
			fecha: cotizacion.fecha.toISOString(),
			vencimiento: cotizacion.vencimiento ? cotizacion.vencimiento.toISOString() : null,
			fechaInicioEstimada: cotizacion.fechaInicioEstimada
				? cotizacion.fechaInicioEstimada.toISOString()
				: null,
			subtotal: toNumber(cotizacion.subtotal),
			iva: toNumber(cotizacion.iva),
			total,
			notas: cotizacion.notas,
			cliente: cotizacion.cliente
				? {
						id: cotizacion.cliente.id,
						nombre: cotizacion.cliente.nombre,
						empresa: cotizacion.cliente.empresa,
						correo: cotizacion.cliente.correo,
						telefono: cotizacion.cliente.telefono
					}
				: null,
			conceptos: cotizacion.conceptos.map((c) => ({
				id: c.id,
				descripcion: c.descripcion,
				cantidad: toNumber(c.cantidad),
				precioUnitario: toNumber(c.precioUnitario),
				subtotal: toNumber(c.subtotal)
			})),
			pagos: cotizacion.pagos.map((p) => ({
				id: p.id,
				monto: toNumber(p.monto),
				fecha: p.fecha.toISOString(),
				metodo: p.metodo,
				referencia: p.referencia
			})),
			historial: cotizacion.historial.map((h) => ({
				id: h.id,
				estadoAnterior: h.estadoAnterior,
				estadoNuevo: h.estadoNuevo,
				nota: h.nota,
				creadoEn: h.creadoEn.toISOString()
			}))
		},
		resumenPagos: { pagado, pendiente, total }
	};
}

export const actions = {
	cambiarEstado: async ({ request, params, locals, url }) => {
		const formData = await request.formData();
		const nuevoEstado = String(formData.get('estado') ?? '');
		const nota = String(formData.get('nota') ?? '').trim() || null;
		const autor = await nombreUsuarioActual(locals);

		const cotizacion = await prisma.cotizacion.findUnique({
			where: { id: params.id },
			include: { cliente: true, conceptos: true }
		});

		if (!cotizacion) return fail(404, { error: 'Cotización no encontrada' });

		if (!puedeTransicionar(cotizacion.estado, nuevoEstado)) {
			return fail(400, {
				error: `No se puede pasar de ${cotizacion.estado} a ${nuevoEstado}`
			});
		}

		const estadoAnterior = cotizacion.estado;
		let notaHistorial = nota;

		if (nuevoEstado === 'ENVIADA' && cotizacion.cliente) {
			const conceptos = cotizacion.conceptos.map((c) => ({
				descripcion: c.descripcion,
				cantidad: toNumber(c.cantidad),
				precioUnitario: toNumber(c.precioUnitario),
				subtotal: toNumber(c.subtotal)
			}));

			const html = templateCotizacionEnviada({
				cliente: { nombre: cotizacion.cliente.nombre },
				cotizacion: {
					numero: cotizacion.numero,
					subtotal: toNumber(cotizacion.subtotal),
					iva: toNumber(cotizacion.iva),
					total: toNumber(cotizacion.total),
					vencimiento: cotizacion.vencimiento,
					notas: cotizacion.notas
				},
				conceptos,
				contactoEmail: process.env.FROM_EMAIL || null,
				verUrl: urlVerCotizacion(cotizacion.id, url)
			});

			const { ok, error: emailError } = await sendEmail({
				to: cotizacion.cliente.correo,
				subject: `Cotización ${cotizacion.numero} — ${toNumber(cotizacion.total)} MXN`,
				html
			});

			if (!ok) {
				console.error('[cotizaciones] correo ENVIADA falló:', emailError);
				return fail(400, { error: MSG_ERROR_CORREO });
			}

			const notaCorreo = `Correo enviado a ${cotizacion.cliente.correo}`;
			notaHistorial = nota ? `${nota} · ${notaCorreo}` : notaCorreo;
		}

		if (nuevoEstado === 'APROBADA' && cotizacion.cliente) {
			const html = templateCotizacionAprobada({
				cliente: { nombre: cotizacion.cliente.nombre },
				cotizacion: {
					numero: cotizacion.numero,
					total: toNumber(cotizacion.total),
					vencimiento: cotizacion.vencimiento,
					fechaInicioEstimada: cotizacion.fechaInicioEstimada
				},
				contactoEmail: process.env.FROM_EMAIL || null
			});

			const { ok, error: emailError } = await sendEmail({
				to: cotizacion.cliente.correo,
				subject: `Cotización ${cotizacion.numero} aprobada`,
				html
			});

			if (!ok) {
				console.error('[cotizaciones] correo APROBADA falló:', emailError);
				return fail(400, { error: MSG_ERROR_CORREO });
			}

			const notaCorreo = `Correo de aprobación enviado a ${cotizacion.cliente.correo}`;
			notaHistorial = nota ? `${nota} · ${notaCorreo}` : notaCorreo;
		}

		await prisma.$transaction(async (tx) => {
			await tx.cotizacion.update({
				where: { id: params.id },
				data: { estado: /** @type {any} */ (nuevoEstado) }
			});
			await tx.historialCot.create({
				data: {
					cotizacionId: params.id,
					estadoAnterior,
					estadoNuevo: /** @type {any} */ (nuevoEstado),
					nota: notaConAutor(notaHistorial, autor)
				}
			});
		});

		return { success: true, flash: `Estado actualizado a ${nuevoEstado}` };
	},

	registrarPago: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const values = {
			monto: String(formData.get('monto') ?? ''),
			fecha: String(formData.get('fecha') ?? ''),
			metodo: String(formData.get('metodo') ?? ''),
			referencia: String(formData.get('referencia') ?? '')
		};

		const parsed = pagoSchema.safeParse(values);
		if (!parsed.success) {
			return fail(400, {
				action: 'registrarPago',
				errors: zodErrorsToObject(parsed.error),
				values
			});
		}

		const cotizacion = await prisma.cotizacion.findUnique({ where: { id: params.id } });
		if (!cotizacion) return fail(404, { error: 'Cotización no encontrada' });

		if (!puedeRegistrarPago(cotizacion.estado)) {
			return fail(400, {
				action: 'registrarPago',
				errors: {
					_form: 'Solo se pueden registrar pagos en cotizaciones APROBADA'
				},
				values
			});
		}

		const fechaPago = parsed.data.fecha;
		const fechaCot = cotizacion.fecha.toISOString().slice(0, 10);
		if (fechaPago < fechaCot) {
			return fail(400, {
				action: 'registrarPago',
				errors: {
					fecha: `La fecha del pago no puede ser anterior a la cotización (${fechaCot})`
				},
				values
			});
		}

		const pagadoActual = await sumaPagos(params.id);
		const total = toNumber(cotizacion.total);
		const pendiente = Math.max(0, total - pagadoActual);

		if (pendiente <= 0) {
			return fail(400, {
				action: 'registrarPago',
				errors: { monto: 'Esta cotización ya no tiene saldo pendiente' },
				values
			});
		}

		if (parsed.data.monto > pendiente + 0.001) {
			return fail(400, {
				action: 'registrarPago',
				errors: { monto: `El monto no puede superar el pendiente (${pendiente.toFixed(2)})` },
				values
			});
		}

		await prisma.pago.create({
			data: {
				cotizacionId: params.id,
				monto: parsed.data.monto,
				fecha: new Date(parsed.data.fecha),
				metodo: parsed.data.metodo,
				referencia: parsed.data.referencia
			}
		});

		const nuevoPagado = await sumaPagos(params.id);
		const saldoPendiente = Math.max(0, total - nuevoPagado);

		let flash = 'Pago registrado correctamente';
		if (saldoPendiente <= 0.001 && !estaLiquidada(cotizacion.estado)) {
			const autor = await nombreUsuarioActual(locals);
			await prisma.$transaction(async (tx) => {
				await tx.cotizacion.update({
					where: { id: params.id },
					data: { estado: 'FACTURADA' }
				});
				await tx.historialCot.create({
					data: {
						cotizacionId: params.id,
						estadoAnterior: cotizacion.estado,
						estadoNuevo: 'FACTURADA',
						nota: notaConAutor(
							'Marcada como FACTURADA al liquidar el 100% de los pagos',
							autor
						)
					}
				});
			});
			flash = 'Pago registrado. La cotización quedó FACTURADA al saldarse al 100%.';
		}

		return {
			success: true,
			flash,
			saldoPendiente
		};
	},

	eliminarPago: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const pagoId = String(formData.get('pagoId') ?? '');

		const cotizacion = await prisma.cotizacion.findUnique({ where: { id: params.id } });
		if (!cotizacion) return fail(404, { error: 'Cotización no encontrada' });

		if (!['APROBADA', 'FACTURADA', 'PAGADA'].includes(cotizacion.estado)) {
			return fail(400, {
				action: 'eliminarPago',
				error: 'Solo se pueden eliminar pagos de cotizaciones APROBADA o FACTURADA'
			});
		}

		const pago = await prisma.pago.findFirst({
			where: { id: pagoId, cotizacionId: params.id }
		});
		if (!pago) {
			return fail(404, { action: 'eliminarPago', error: 'Pago no encontrado' });
		}

		await prisma.pago.delete({ where: { id: pagoId } });

		const nuevoPagado = await sumaPagos(params.id);
		const saldoPendiente = Math.max(0, toNumber(cotizacion.total) - nuevoPagado);

		let flash = 'Pago eliminado correctamente';

		// Si estaba liquidada y vuelve a haber saldo → reabrir como APROBADA
		if (estaLiquidada(cotizacion.estado) && saldoPendiente > 0.001) {
			const autor = await nombreUsuarioActual(locals);
			await prisma.$transaction(async (tx) => {
				await tx.cotizacion.update({
					where: { id: params.id },
					data: { estado: 'APROBADA' }
				});
				await tx.historialCot.create({
					data: {
						cotizacionId: params.id,
						estadoAnterior: cotizacion.estado,
						estadoNuevo: 'APROBADA',
						nota: notaConAutor(
							'Reabierta a APROBADA tras eliminar un pago (saldo pendiente de nuevo)',
							autor
						)
					}
				});
			});
			flash =
				'Pago eliminado. La cotización volvió a APROBADA porque hay saldo pendiente.';
		}

		return {
			success: true,
			flash,
			saldoPendiente
		};
	}
};

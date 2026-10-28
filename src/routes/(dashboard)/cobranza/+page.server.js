import { fail } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { sendEmail } from '#lib/email.js';
import { templateRecordatorioPago } from '#lib/emailTemplates.js';
import { nombreUsuarioActual, notaConAutor } from '#lib/auth/usuarioActual.js';
import { datosDespacho, tieneDatosTransferencia } from '#lib/despacho.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

/** @param {Date} desde */
function diasDesde(desde) {
	const ms = Date.now() - new Date(desde).getTime();
	return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

function transferenciaPublica() {
	const d = datosDespacho();
	if (!tieneDatosTransferencia(d)) return null;
	return {
		banco: d.banco,
		clabe: d.clabe,
		beneficiario: d.beneficiario
	};
}

export async function load({ depends }) {
	depends('app:cobranza');

	const cotizaciones = await prisma.cotizacion.findMany({
		where: { estado: { in: ['APROBADA', 'FACTURADA'] } },
		include: { cliente: true, pagos: true }
	});

	const filas = cotizaciones
		.map((cot) => {
			const total = toNumber(cot.total);
			const pagado = cot.pagos.reduce((acc, p) => acc + toNumber(p.monto), 0);
			const saldoPendiente = Math.max(0, total - pagado);
			const diasTranscurridos = diasDesde(cot.fecha);
			return {
				id: cot.id,
				numero: cot.numero,
				estado: cot.estado,
				fecha: cot.fecha.toISOString(),
				total,
				pagado,
				saldoPendiente,
				diasTranscurridos,
				clienteId: cot.clienteId,
				clienteNombre: cot.cliente?.nombre ?? '—',
				clienteCorreo: cot.cliente?.correo ?? '',
				clienteEmpresa: cot.cliente?.empresa ?? null
			};
		})
		.filter((f) => f.saldoPendiente > 0)
		.sort((a, b) => b.diasTranscurridos - a.diasTranscurridos);

	const carteraPendiente = filas.reduce((acc, f) => acc + f.saldoPendiente, 0);

	return {
		filas,
		carteraPendiente,
		transferencia: transferenciaPublica()
	};
}

export const actions = {
	enviarRecordatorio: async ({ request, locals }) => {
		const formData = await request.formData();
		const cotizacionId = String(formData.get('cotizacionId') ?? '');
		const autor = await nombreUsuarioActual(locals);

		const cotizacion = await prisma.cotizacion.findUnique({
			where: { id: cotizacionId },
			include: { cliente: true, pagos: true }
		});

		if (!cotizacion || !cotizacion.cliente) {
			return fail(404, { error: 'Cotización o cliente no encontrado' });
		}

		const total = toNumber(cotizacion.total);
		const pagado = cotizacion.pagos.reduce((acc, p) => acc + toNumber(p.monto), 0);
		const saldoPendiente = Math.max(0, total - pagado);

		if (saldoPendiente <= 0) {
			return fail(400, { error: 'Esta cotización no tiene saldo pendiente' });
		}

		const inicioDia = new Date();
		inicioDia.setHours(0, 0, 0, 0);

		const yaEnviadoHoy = await prisma.historialCot.findFirst({
			where: {
				creadoEn: { gte: inicioDia },
				nota: { contains: 'Recordatorio de pago' },
				cotizacion: { clienteId: cotizacion.clienteId }
			}
		});

		if (yaEnviadoHoy) {
			return fail(400, {
				error: `Ya se envió un recordatorio hoy a ${cotizacion.cliente.nombre}. Máximo 1 por día por cliente.`
			});
		}

		const transferencia = transferenciaPublica();
		const html = templateRecordatorioPago({
			cliente: { nombre: cotizacion.cliente.nombre },
			cotizacion: { numero: cotizacion.numero, fecha: cotizacion.fecha },
			saldoPendiente,
			transferencia
		});

		const { ok, error: emailError } = await sendEmail({
			to: cotizacion.cliente.correo,
			subject: `Recordatorio de pago — ${cotizacion.numero}`,
			html
		});

		if (!ok) {
			return fail(400, {
				error:
					emailError === 'missing_env'
						? 'Configura RESEND_API_KEY y FROM_EMAIL para enviar recordatorios'
						: `No se pudo enviar el correo (${emailError})`
			});
		}

		await prisma.historialCot.create({
			data: {
				cotizacionId: cotizacion.id,
				estadoAnterior: cotizacion.estado,
				estadoNuevo: cotizacion.estado,
				nota: notaConAutor(
					`Recordatorio de pago enviado a ${cotizacion.cliente.correo}`,
					autor
				)
			}
		});

		return {
			success: true,
			flash: `Recordatorio enviado a ${cotizacion.cliente.correo}`
		};
	}
};

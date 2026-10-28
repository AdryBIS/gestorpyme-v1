import { error } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { firmaValida, firmarCotizacion, appBaseUrl } from '#lib/cotizacion/enlacePublico.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

export async function load({ params, url }) {
	const firma = url.searchParams.get('s');
	if (!firmaValida(params.id, firma)) {
		throw error(403, 'Enlace inválido o expirado');
	}

	const cotizacion = await prisma.cotizacion.findUnique({
		where: { id: params.id },
		include: { cliente: true, conceptos: true }
	});

	if (!cotizacion || !cotizacion.cliente) {
		throw error(404, 'Cotización no encontrada');
	}

	const base = appBaseUrl();
	const s = firmarCotizacion(params.id);
	const pdfUrl = base
		? `${base}/ver-cotizacion/${params.id}/pdf?s=${s}`
		: `/ver-cotizacion/${params.id}/pdf?s=${s}`;

	return {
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
			total: toNumber(cotizacion.total),
			notas: cotizacion.notas,
			cliente: {
				nombre: cotizacion.cliente.nombre,
				empresa: cotizacion.cliente.empresa,
				rfc: cotizacion.cliente.rfc,
				correo: cotizacion.cliente.correo
			},
			conceptos: cotizacion.conceptos.map((c) => ({
				descripcion: c.descripcion,
				cantidad: toNumber(c.cantidad),
				precioUnitario: toNumber(c.precioUnitario),
				subtotal: toNumber(c.subtotal)
			}))
		},
		pdfUrl,
		despachoNombre: process.env.DESPACHO_NOMBRE || 'GestorPyme'
	};
}

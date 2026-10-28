import { error } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { generarPdfCotizacion } from '#lib/cotizacion/pdf.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

export async function GET({ params }) {
	const cotizacion = await prisma.cotizacion.findUnique({
		where: { id: params.id },
		include: { cliente: true, conceptos: true }
	});

	if (!cotizacion || !cotizacion.cliente) {
		throw error(404, 'Cotización no encontrada');
	}

	try {
		const buffer = await generarPdfCotizacion({
			cotizacion: {
				numero: cotizacion.numero,
				estado: cotizacion.estado,
				fecha: cotizacion.fecha,
				vencimiento: cotizacion.vencimiento,
				fechaInicioEstimada: cotizacion.fechaInicioEstimada,
				subtotal: toNumber(cotizacion.subtotal),
				iva: toNumber(cotizacion.iva),
				total: toNumber(cotizacion.total),
				notas: cotizacion.notas
			},
			cliente: {
				nombre: cotizacion.cliente.nombre,
				empresa: cotizacion.cliente.empresa,
				rfc: cotizacion.cliente.rfc,
				correo: cotizacion.cliente.correo,
				telefono: cotizacion.cliente.telefono,
				direccion: cotizacion.cliente.direccion
			},
			conceptos: cotizacion.conceptos.map((c) => ({
				descripcion: c.descripcion,
				cantidad: toNumber(c.cantidad),
				precioUnitario: toNumber(c.precioUnitario),
				subtotal: toNumber(c.subtotal)
			}))
		});

		const filename = `${cotizacion.numero}.pdf`;
		const body = new Uint8Array(buffer);

		return new Response(body, {
			headers: {
				'Content-Type': 'application/pdf',
				'Content-Disposition': `inline; filename="${filename}"`,
				'Content-Length': String(body.byteLength)
			}
		});
	} catch (err) {
		console.error('[pdf] Error generando PDF:', err);
		throw error(500, 'No se pudo generar el PDF');
	}
}

import prisma from '#lib/prisma.js';

/**
 * Genera el siguiente folio COT-YYYY-###
 */
export async function siguienteNumeroCotizacion() {
	const year = new Date().getFullYear();
	const prefix = `COT-${year}-`;

	const ultima = await prisma.cotizacion.findFirst({
		where: { numero: { startsWith: prefix } },
		orderBy: { numero: 'desc' },
		select: { numero: true }
	});

	let seq = 1;
	if (ultima?.numero) {
		const parte = ultima.numero.slice(prefix.length);
		const n = Number.parseInt(parte, 10);
		if (!Number.isNaN(n)) seq = n + 1;
	}

	return `${prefix}${String(seq).padStart(3, '0')}`;
}

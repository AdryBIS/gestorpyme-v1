import prisma from '#lib/prisma.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

export async function load({ depends }) {
	depends('app:cotizaciones');

	const cotizaciones = await prisma.cotizacion.findMany({
		include: { cliente: true },
		orderBy: { creadoEn: 'desc' }
	});

	const clientes = await prisma.cliente.findMany({
		where: { activo: true },
		orderBy: { nombre: 'asc' },
		select: { id: true, nombre: true, empresa: true }
	});

	return {
		cotizaciones: cotizaciones.map((c) => ({
			id: c.id,
			numero: c.numero,
			estado: c.estado,
			fecha: c.fecha.toISOString(),
			vencimiento: c.vencimiento ? c.vencimiento.toISOString() : null,
			total: toNumber(c.total),
			clienteId: c.clienteId,
			clienteNombre: c.cliente?.nombre ?? '—',
			clienteEmpresa: c.cliente?.empresa ?? null
		})),
		clientes
	};
}

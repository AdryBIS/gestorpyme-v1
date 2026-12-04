import { error, fail, redirect } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import {
	ESTADOS_CON_VENTA,
	eliminarClienteDefinitivo
} from '#lib/clientes/eliminar.js';

const ESTADOS_FACTURABLES = ['APROBADA', 'FACTURADA', 'PAGADA'];

/** @param {import('@prisma/client').Decimal | number | string} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

export async function load({ params }) {
	const cliente = await prisma.cliente.findUnique({
		where: { id: params.id },
		include: {
			cotizaciones: {
				orderBy: { creadoEn: 'desc' },
				include: {
					pagos: true
				}
			}
		}
	});

	if (!cliente) {
		throw error(404, 'Cliente no encontrado');
	}

	let totalFacturado = 0;
	let totalCobrado = 0;

	for (const cot of cliente.cotizaciones) {
		if (ESTADOS_FACTURABLES.includes(cot.estado)) {
			totalFacturado += toNumber(cot.total);
		}
		for (const pago of cot.pagos) {
			totalCobrado += toNumber(pago.monto);
		}
	}

	const totalPendiente = Math.max(0, totalFacturado - totalCobrado);
	const numVentas = cliente.cotizaciones.filter((cot) =>
		ESTADOS_CON_VENTA.includes(/** @type {'APROBADA'|'FACTURADA'|'PAGADA'} */ (cot.estado))
	).length;

	return {
		cliente: {
			...cliente,
			puedeEliminar: numVentas === 0,
			numVentas,
			creadoEn: cliente.creadoEn.toISOString(),
			actualizadoEn: cliente.actualizadoEn.toISOString(),
			cotizaciones: cliente.cotizaciones.map((cot) => ({
				id: cot.id,
				numero: cot.numero,
				estado: cot.estado,
				fecha: cot.fecha.toISOString(),
				vencimiento: cot.vencimiento ? cot.vencimiento.toISOString() : null,
				subtotal: toNumber(cot.subtotal),
				iva: toNumber(cot.iva),
				total: toNumber(cot.total),
				notas: cot.notas,
				creadoEn: cot.creadoEn.toISOString()
			}))
		},
		kpis: {
			totalFacturado,
			totalCobrado,
			totalPendiente
		}
	};
}

export const actions = {
	desactivar: async ({ params }) => {
		const cliente = await prisma.cliente.findUnique({ where: { id: params.id } });
		if (!cliente) {
			return fail(404, { error: 'Cliente no encontrado' });
		}

		await prisma.cliente.update({
			where: { id: params.id },
			data: { activo: false }
		});

		throw redirect(303, '/clientes?estado=inactivos');
	},

	reactivar: async ({ params }) => {
		const cliente = await prisma.cliente.findUnique({ where: { id: params.id } });
		if (!cliente) {
			return fail(404, { error: 'Cliente no encontrado' });
		}

		await prisma.cliente.update({
			where: { id: params.id },
			data: { activo: true }
		});

		throw redirect(303, `/clientes/${params.id}`);
	},

	eliminar: async ({ params }) => {
		const result = await eliminarClienteDefinitivo(params.id);
		if (!result.ok) {
			return fail(404, { error: result.error });
		}

		throw redirect(303, '/clientes');
	}
};

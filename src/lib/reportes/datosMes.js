import prisma from '#lib/prisma.js';
import { datosDespacho } from '#lib/despacho.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

/**
 * @param {string | null} mesParam YYYY-MM
 */
export function rangoMes(mesParam) {
	const ahora = new Date();
	let year = ahora.getFullYear();
	let month = ahora.getMonth();

	if (mesParam && /^\d{4}-\d{2}$/.test(mesParam)) {
		const [y, m] = mesParam.split('-').map(Number);
		year = y;
		month = m - 1;
	}

	const inicio = new Date(year, month, 1);
	const fin = new Date(year, month + 1, 1);
	const valor = `${year}-${String(month + 1).padStart(2, '0')}`;
	return {
		inicio,
		fin,
		valor,
		label: inicio.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
	};
}

/**
 * @param {string | null} mesParam
 */
export async function cargarReporteMes(mesParam) {
	const { inicio, fin, valor, label } = rangoMes(mesParam);

	const cotizaciones = await prisma.cotizacion.findMany({
		where: {
			estado: { not: 'BORRADOR' },
			fecha: { gte: inicio, lt: fin }
		},
		include: {
			cliente: true,
			pagos: true
		}
	});

	/** @type {Map<string, { clienteId: string, clienteNombre: string, clienteEmpresa: string | null, numCotizaciones: number, montoTotal: number, montoCobrado: number }>} */
	const porCliente = new Map();

	for (const cot of cotizaciones) {
		const key = cot.clienteId;
		const actual = porCliente.get(key) ?? {
			clienteId: cot.clienteId,
			clienteNombre: cot.cliente?.nombre ?? '—',
			clienteEmpresa: cot.cliente?.empresa ?? null,
			numCotizaciones: 0,
			montoTotal: 0,
			montoCobrado: 0
		};

		actual.numCotizaciones += 1;
		actual.montoTotal += toNumber(cot.total);
		actual.montoCobrado += cot.pagos.reduce((acc, p) => {
			const f = new Date(p.fecha);
			if (f >= inicio && f < fin) return acc + toNumber(p.monto);
			return acc;
		}, 0);

		porCliente.set(key, actual);
	}

	const totalMes = [...porCliente.values()].reduce((acc, r) => acc + r.montoTotal, 0);

	const filas = [...porCliente.values()]
		.map((r) => ({
			...r,
			porcentaje: totalMes > 0 ? (r.montoTotal / totalMes) * 100 : 0
		}))
		.sort((a, b) => b.montoTotal - a.montoTotal);

	const despacho = datosDespacho();

	return {
		mes: valor,
		mesLabel: label,
		filas,
		totalMes,
		totalCobrado: filas.reduce((acc, f) => acc + f.montoCobrado, 0),
		numCotizaciones: cotizaciones.length,
		despacho: {
			nombre: despacho.nombre,
			rfc: despacho.rfc,
			contactoEmail: despacho.contactoEmail
		}
	};
}

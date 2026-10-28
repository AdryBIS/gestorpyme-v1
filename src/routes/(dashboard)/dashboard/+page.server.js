import prisma from '#lib/prisma.js';

/** @param {import('@prisma/client').Decimal | number | string | null | undefined} value */
function toNumber(value) {
	if (value == null) return 0;
	return Number(value);
}

/**
 * Etiqueta corta de mes en es-MX, ej. "oct 2026"
 * @param {Date} d
 */
function labelMes(d) {
	return d.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
}

/**
 * Clave YYYY-MM para agrupar
 * @param {Date} d
 */
function keyMes(d) {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	return `${y}-${m}`;
}

export async function load() {
	const ahora = new Date();
	const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
	const inicio6 = new Date(ahora.getFullYear(), ahora.getMonth() - 5, 1);
	const keyMesActual = keyMes(ahora);

	// Menos consultas en paralelo = menos presión al pooler de Supabase
	const [cotizacionesAbiertasMes, pagos6Meses, groupEstados, ultimasRaw, cotsPendientes] =
		await Promise.all([
			// Cotizado del mes: monto aún pendiente en cotizaciones abiertas del mes
			prisma.cotizacion.findMany({
				where: {
					estado: { in: ['ENVIADA', 'APROBADA', 'FACTURADA'] },
					fecha: { gte: inicioMes }
				},
				select: {
					total: true,
					pagos: { select: { monto: true } }
				}
			}),
			prisma.pago.findMany({
				where: { fecha: { gte: inicio6 } },
				select: { monto: true, fecha: true }
			}),
			prisma.cotizacion.groupBy({
				by: ['estado'],
				_count: { id: true }
			}),
			prisma.cotizacion.findMany({
				orderBy: { creadoEn: 'desc' },
				take: 5,
				include: { cliente: { select: { nombre: true, empresa: true } } }
			}),
			prisma.cotizacion.findMany({
				where: { estado: { in: ['APROBADA', 'FACTURADA'] } },
				include: {
					cliente: { select: { id: true, nombre: true, empresa: true } },
					pagos: { select: { monto: true } }
				}
			})
		]);

	const totalCotizado = cotizacionesAbiertasMes.reduce((s, c) => {
		const pagado = c.pagos.reduce((sp, p) => sp + toNumber(p.monto), 0);
		return s + Math.max(0, toNumber(c.total) - pagado);
	}, 0);

	const totalCobrado = pagos6Meses
		.filter((p) => keyMes(new Date(p.fecha)) === keyMesActual)
		.reduce((s, p) => s + toNumber(p.monto), 0);

	const carteraPendiente = cotsPendientes.reduce((s, c) => {
		const pagado = c.pagos.reduce((sp, p) => sp + toNumber(p.monto), 0);
		return s + Math.max(0, toNumber(c.total) - pagado);
	}, 0);

	const countByEstado = Object.fromEntries(groupEstados.map((g) => [g.estado, g._count.id]));
	const cotsActivas =
		(countByEstado.ENVIADA ?? 0) + (countByEstado.APROBADA ?? 0) + (countByEstado.FACTURADA ?? 0);

	/** @type {Map<string, { label: string, total: number }>} */
	const mapaMeses = new Map();
	for (let i = 0; i < 6; i++) {
		const d = new Date(ahora.getFullYear(), ahora.getMonth() - 5 + i, 1);
		mapaMeses.set(keyMes(d), { label: labelMes(d), total: 0 });
	}
	for (const p of pagos6Meses) {
		const slot = mapaMeses.get(keyMes(new Date(p.fecha)));
		if (slot) slot.total += toNumber(p.monto);
	}
	const ingresosPorMes = [...mapaMeses.values()];

	const ordenEstados = ['BORRADOR', 'ENVIADA', 'APROBADA', 'RECHAZADA', 'FACTURADA', 'PAGADA'];
	const cotsPorEstado = ordenEstados.map((estado) => ({
		estado,
		count: countByEstado[estado] ?? 0
	}));

	const ultimasCots = ultimasRaw.map((c) => ({
		id: c.id,
		numero: c.numero,
		estado: c.estado,
		total: toNumber(c.total),
		fecha: c.fecha.toISOString(),
		clienteNombre: c.cliente?.nombre ?? '—',
		clienteEmpresa: c.cliente?.empresa ?? null
	}));

	/** @type {Map<string, { id: string, nombre: string, empresa: string | null, pendiente: number }>} */
	const porCliente = new Map();
	for (const c of cotsPendientes) {
		if (!c.cliente) continue;
		const pagado = c.pagos.reduce((sp, p) => sp + toNumber(p.monto), 0);
		const pendiente = Math.max(0, toNumber(c.total) - pagado);
		if (pendiente <= 0) continue;
		const prev = porCliente.get(c.cliente.id);
		if (prev) {
			prev.pendiente += pendiente;
		} else {
			porCliente.set(c.cliente.id, {
				id: c.cliente.id,
				nombre: c.cliente.nombre,
				empresa: c.cliente.empresa,
				pendiente
			});
		}
	}
	const topClientes = [...porCliente.values()]
		.sort((a, b) => b.pendiente - a.pendiente)
		.slice(0, 3);

	return {
		totalCotizado,
		totalCobrado,
		carteraPendiente,
		cotsActivas,
		ingresosPorMes,
		cotsPorEstado,
		ultimasCots,
		topClientes
	};
}

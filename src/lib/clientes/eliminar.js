import prisma from '#lib/prisma.js';

/** Estados que implican venta / compromiso comercial con el cliente */
export const ESTADOS_CON_VENTA = /** @type {const} */ (['APROBADA', 'FACTURADA', 'PAGADA']);

/**
 * Un cliente con cotizaciones APROBADA/FACTURADA/PAGADA ya tiene venta:
 * no se elimina, solo se desactiva.
 * @param {string} clienteId
 * @returns {Promise<{ puedeEliminar: boolean, ventas: number, cotizaciones: number }>}
 */
export async function estadoEliminacionCliente(clienteId) {
	const cliente = await prisma.cliente.findUnique({
		where: { id: clienteId },
		include: {
			_count: {
				select: {
					cotizaciones: true
				}
			},
			cotizaciones: {
				where: { estado: { in: [...ESTADOS_CON_VENTA] } },
				select: { id: true }
			}
		}
	});

	if (!cliente) {
		return { puedeEliminar: false, ventas: 0, cotizaciones: 0 };
	}

	const ventas = cliente.cotizaciones.length;
	return {
		puedeEliminar: ventas === 0,
		ventas,
		cotizaciones: cliente._count.cotizaciones
	};
}

/**
 * Elimina un cliente y su historial solo si aún no tiene ventas.
 * @param {string} clienteId
 * @returns {Promise<{ ok: true, nombre: string, cotizaciones: number } | { ok: false, error: string }>}
 */
export async function eliminarClienteDefinitivo(clienteId) {
	const cliente = await prisma.cliente.findUnique({
		where: { id: clienteId },
		include: {
			_count: { select: { cotizaciones: true } },
			cotizaciones: {
				where: { estado: { in: [...ESTADOS_CON_VENTA] } },
				select: { id: true }
			}
		}
	});

	if (!cliente) {
		return { ok: false, error: 'Cliente no encontrado' };
	}

	if (cliente.cotizaciones.length > 0) {
		return {
			ok: false,
			error:
				'Este cliente ya tiene ventas (cotizaciones aprobadas o facturadas). Solo puedes desactivarlo.'
		};
	}

	const cotizaciones = cliente._count.cotizaciones;

	try {
		await prisma.$transaction(async (tx) => {
			const cots = await tx.cotizacion.findMany({
				where: { clienteId },
				select: { id: true }
			});
			const ids = cots.map((c) => c.id);

			if (ids.length) {
				await tx.pago.deleteMany({ where: { cotizacionId: { in: ids } } });
				await tx.historialCot.deleteMany({ where: { cotizacionId: { in: ids } } });
				await tx.concepto.deleteMany({ where: { cotizacionId: { in: ids } } });
				await tx.cotizacion.deleteMany({ where: { clienteId } });
			}

			await tx.cliente.delete({ where: { id: clienteId } });
		});
	} catch (err) {
		console.error('[clientes] eliminar', err);
		return { ok: false, error: 'No se pudo eliminar el cliente' };
	}

	return { ok: true, nombre: cliente.nombre, cotizaciones };
}

/**
 * Elimina varios clientes en secuencia (omite/bloquea los que ya tienen venta).
 * @param {string[]} clienteIds
 * @returns {Promise<{ ok: true, eliminados: number, cotizaciones: number, omitidos: number } | { ok: false, error: string }>}
 */
export async function eliminarClientesDefinitivo(clienteIds) {
	const ids = [...new Set(clienteIds.map((id) => String(id ?? '').trim()).filter(Boolean))];
	if (!ids.length) {
		return { ok: false, error: 'Selecciona al menos un cliente' };
	}

	let eliminados = 0;
	let cotizaciones = 0;
	let omitidos = 0;

	for (const id of ids) {
		const result = await eliminarClienteDefinitivo(id);
		if (!result.ok) {
			if (result.error?.includes('ya tiene ventas')) {
				omitidos += 1;
				continue;
			}
			if (eliminados === 0 && omitidos === 0) return result;
			break;
		}
		eliminados += 1;
		cotizaciones += result.cotizaciones;
	}

	if (eliminados === 0) {
		return {
			ok: false,
			error:
				omitidos > 0
					? 'Ninguno de los seleccionados se puede eliminar: ya tienen ventas. Desactívalos en su lugar.'
					: 'No se pudo eliminar ningún cliente'
		};
	}

	return { ok: true, eliminados, cotizaciones, omitidos };
}

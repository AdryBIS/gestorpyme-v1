import prisma from '#lib/prisma.js';

/**
 * Elimina un cliente y todo su historial de cotizaciones (conceptos, pagos, historial).
 * @param {string} clienteId
 * @returns {Promise<{ ok: true, nombre: string, cotizaciones: number } | { ok: false, error: string }>}
 */
export async function eliminarClienteDefinitivo(clienteId) {
	const cliente = await prisma.cliente.findUnique({
		where: { id: clienteId },
		include: { _count: { select: { cotizaciones: true } } }
	});

	if (!cliente) {
		return { ok: false, error: 'Cliente no encontrado' };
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

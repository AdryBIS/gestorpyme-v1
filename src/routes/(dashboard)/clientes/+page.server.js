import { fail } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import {
	ESTADOS_CON_VENTA,
	eliminarClienteDefinitivo,
	eliminarClientesDefinitivo
} from '#lib/clientes/eliminar.js';
import { clienteSchema, parseClienteForm, zodErrorsToObject } from '#lib/validations/cliente.js';

/**
 * @param {string} nombre
 * @param {string | null} [excludeId]
 */
async function nombreYaExiste(nombre, excludeId = null) {
	const normalizado = nombre.trim().toLowerCase();
	const candidatos = await prisma.cliente.findMany({
		select: { id: true, nombre: true }
	});
	return candidatos.some(
		(c) =>
			c.id !== excludeId && c.nombre.trim().toLowerCase() === normalizado
	);
}

export async function load({ depends, url }) {
	depends('app:clientes');

	const filtro = url.searchParams.get('estado') ?? 'activos';
	/** @type {{ activo?: boolean }} */
	const where =
		filtro === 'inactivos' ? { activo: false } : filtro === 'todos' ? {} : { activo: true };

	const clientes = await prisma.cliente.findMany({
		where,
		orderBy: { creadoEn: 'desc' },
		include: {
			_count: { select: { cotizaciones: true } },
			cotizaciones: {
				where: { estado: { in: [...ESTADOS_CON_VENTA] } },
				select: { id: true }
			}
		}
	});

	return {
		filtro,
		clientes: clientes.map(({ _count, cotizaciones, ...c }) => ({
			...c,
			numCotizaciones: _count.cotizaciones,
			numVentas: cotizaciones.length,
			puedeEliminar: cotizaciones.length === 0,
			creadoEn: c.creadoEn.toISOString(),
			actualizadoEn: c.actualizadoEn.toISOString()
		}))
	};
}

export const actions = {
	crear: async ({ request }) => {
		const formData = await request.formData();
		const values = parseClienteForm(formData);
		const parsed = clienteSchema.safeParse(values);

		if (!parsed.success) {
			return fail(400, { action: 'crear', errors: zodErrorsToObject(parsed.error), values });
		}

		if (await nombreYaExiste(parsed.data.nombre)) {
			return fail(400, {
				action: 'crear',
				errors: {
					nombre: 'Ya existe un cliente con este nombre. Usa un nombre distinto para distinguirlos.'
				},
				values
			});
		}

		try {
			await prisma.cliente.create({ data: parsed.data });
		} catch (err) {
			if (err?.code === 'P2002') {
				const rfc = parsed.data.rfc;
				const inactivo =
					rfc != null
						? await prisma.cliente.findFirst({ where: { rfc, activo: false } })
						: null;
				return fail(400, {
					action: 'crear',
					errors: {
						rfc: inactivo
							? 'Este RFC pertenece a un cliente inactivo. Ábrelo y reactívalo.'
							: 'Este RFC ya está registrado'
					},
					values,
					clienteInactivoId: inactivo?.id ?? null
				});
			}
			console.error('[clientes] crear', err);
			return fail(500, {
				action: 'crear',
				errors: { _form: 'No se pudo crear el cliente' },
				values
			});
		}

		return {
			action: 'crear',
			success: true,
			flash: 'Cliente creado correctamente'
		};
	},

	editar: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '');
		const values = parseClienteForm(formData);

		if (!id) {
			return fail(400, {
				action: 'editar',
				errors: { _form: 'Cliente no válido' },
				values
			});
		}

		const existente = await prisma.cliente.findUnique({ where: { id } });
		if (!existente || !existente.activo) {
			return fail(400, {
				action: 'editar',
				errors: { _form: 'Solo se pueden editar clientes activos' },
				values: { ...values, id }
			});
		}

		const parsed = clienteSchema.safeParse(values);
		if (!parsed.success) {
			return fail(400, {
				action: 'editar',
				errors: zodErrorsToObject(parsed.error),
				values: { ...values, id }
			});
		}

		if (await nombreYaExiste(parsed.data.nombre, id)) {
			return fail(400, {
				action: 'editar',
				errors: {
					nombre: 'Ya existe otro cliente con este nombre. Usa un nombre distinto.'
				},
				values: { ...values, id }
			});
		}

		try {
			await prisma.cliente.update({
				where: { id },
				data: parsed.data
			});
		} catch (err) {
			if (err?.code === 'P2002') {
				return fail(400, {
					action: 'editar',
					errors: { rfc: 'Este RFC ya está registrado' },
					values: { ...values, id }
				});
			}
			console.error('[clientes] editar', err);
			return fail(500, {
				action: 'editar',
				errors: { _form: 'No se pudo actualizar el cliente' },
				values: { ...values, id }
			});
		}

		return {
			action: 'editar',
			success: true,
			flash: 'Cliente actualizado correctamente'
		};
	},

	desactivar: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '');

		if (!id) {
			return fail(400, { action: 'desactivar', error: 'Cliente no válido' });
		}

		const cliente = await prisma.cliente.findUnique({ where: { id } });
		if (!cliente) {
			return fail(404, { action: 'desactivar', error: 'Cliente no encontrado' });
		}

		if (!cliente.activo) {
			return { action: 'desactivar', success: true, flash: 'El cliente ya estaba inactivo' };
		}

		await prisma.cliente.update({
			where: { id },
			data: { activo: false }
		});

		return {
			action: 'desactivar',
			success: true,
			flash: `Cliente "${cliente.nombre}" desactivado. Ya no aparecerá en el listado activo.`
		};
	},

	reactivar: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '');

		if (!id) {
			return fail(400, { action: 'reactivar', error: 'Cliente no válido' });
		}

		const cliente = await prisma.cliente.findUnique({ where: { id } });
		if (!cliente) {
			return fail(404, { action: 'reactivar', error: 'Cliente no encontrado' });
		}

		if (cliente.activo) {
			return { action: 'reactivar', success: true, flash: 'El cliente ya estaba activo' };
		}

		await prisma.cliente.update({
			where: { id },
			data: { activo: true }
		});

		return {
			action: 'reactivar',
			success: true,
			flash: `Cliente "${cliente.nombre}" reactivado correctamente`
		};
	},

	eliminar: async ({ request }) => {
		const formData = await request.formData();
		const id = String(formData.get('id') ?? '');

		if (!id) {
			return fail(400, { action: 'eliminar', error: 'Cliente no válido' });
		}

		const result = await eliminarClienteDefinitivo(id);
		if (!result.ok) {
			return fail(400, { action: 'eliminar', error: result.error });
		}

		return {
			action: 'eliminar',
			success: true,
			flash: `Cliente "${result.nombre}" eliminado definitivamente`
		};
	},

	eliminarVarios: async ({ request }) => {
		const formData = await request.formData();
		const ids = formData.getAll('ids').map((v) => String(v));

		const result = await eliminarClientesDefinitivo(ids);
		if (!result.ok) {
			return fail(400, { action: 'eliminarVarios', error: result.error });
		}

		const cot =
			result.cotizaciones > 0
				? ` (${result.cotizaciones} cotización(es) relacionadas)`
				: '';
		const omitidos =
			result.omitidos > 0
				? ` · ${result.omitidos} omitido(s) por tener ventas`
				: '';

		return {
			action: 'eliminarVarios',
			success: true,
			flash: `${result.eliminados} cliente(s) eliminado(s)${cot}${omitidos}`
		};
	}
};

import { fail } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { clienteSchema, parseClienteForm, zodErrorsToObject } from '#lib/validations/cliente.js';

export async function load({ depends }) {
	depends('app:clientes');

	const clientes = await prisma.cliente.findMany({
		where: { activo: true },
		orderBy: { creadoEn: 'desc' }
	});

	return {
		clientes: clientes.map((c) => ({
			...c,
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

		try {
			await prisma.cliente.create({ data: parsed.data });
		} catch (err) {
			if (err?.code === 'P2002') {
				return fail(400, {
					action: 'crear',
					errors: { rfc: 'Este RFC ya está registrado' },
					values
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
	}
};

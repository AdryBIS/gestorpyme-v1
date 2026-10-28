import { z } from 'zod';

export const clienteSchema = z.object({
	nombre: z.string().trim().min(1, 'El nombre es requerido'),
	empresa: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v : null)),
	rfc: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v.toUpperCase() : null))
		.refine((v) => v === null || (v.length >= 12 && v.length <= 13), {
			message: 'El RFC debe tener 12 o 13 caracteres'
		}),
	correo: z.string().trim().email('Correo inválido').min(1, 'El correo es requerido'),
	telefono: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v.replace(/[\s\-()]/g, '') : null))
		.refine((v) => v === null || /^\d{10}$/.test(v), {
			message: 'El teléfono debe tener exactamente 10 dígitos (solo números)'
		}),
	direccion: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v : null)),
	notas: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v : null))
});

/**
 * @param {FormData} formData
 */
export function parseClienteForm(formData) {
	return {
		nombre: String(formData.get('nombre') ?? ''),
		empresa: String(formData.get('empresa') ?? ''),
		rfc: String(formData.get('rfc') ?? ''),
		correo: String(formData.get('correo') ?? ''),
		telefono: String(formData.get('telefono') ?? ''),
		direccion: String(formData.get('direccion') ?? ''),
		notas: String(formData.get('notas') ?? '')
	};
}

/**
 * @param {import('zod').ZodError} error
 */
export function zodErrorsToObject(error) {
	/** @type {Record<string, string>} */
	const errors = {};
	for (const issue of error.issues) {
		const key = issue.path[0];
		if (typeof key === 'string' && !errors[key]) {
			errors[key] = issue.message;
		}
	}
	return errors;
}

import { z } from 'zod';

export const conceptoSchema = z.object({
	descripcion: z.string().trim().min(1, 'Descripción requerida'),
	cantidad: z.coerce.number().positive('Cantidad debe ser mayor a 0'),
	precioUnitario: z.coerce.number().min(0, 'Precio inválido')
});

export const cotizacionSchema = z.object({
	clienteId: z.string().min(1, 'Selecciona un cliente'),
	fecha: z.string().min(1, 'Fecha requerida'),
	vencimiento: z
		.string()
		.optional()
		.transform((v) => (v ? v : null)),
	fechaInicioEstimada: z
		.string()
		.optional()
		.transform((v) => (v ? v : null)),
	notas: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v : null)),
	conceptos: z.array(conceptoSchema).min(1, 'Agrega al menos un concepto'),
	intent: z.enum(['borrador', 'enviar'])
});

export const pagoSchema = z.object({
	monto: z.coerce.number().positive('El monto debe ser mayor a 0'),
	fecha: z.string().min(1, 'Fecha requerida'),
	metodo: z.enum(['TRANSFERENCIA', 'EFECTIVO', 'CHEQUE', 'TARJETA']),
	referencia: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v : null))
});

/**
 * @param {import('zod').ZodError} error
 */
export function zodErrorsToObject(error) {
	/** @type {Record<string, string>} */
	const errors = {};
	for (const issue of error.issues) {
		const key = issue.path.length ? issue.path.join('.') : '_form';
		if (!errors[key]) errors[key] = issue.message;
	}
	return errors;
}

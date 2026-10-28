import { z } from 'zod';

export const conceptoSchema = z.object({
	descripcion: z.string().trim().min(1, 'Descripción requerida'),
	cantidad: z.coerce
		.number()
		.int('La cantidad debe ser un número entero (sin decimales)')
		.positive('Cantidad debe ser mayor a 0'),
	precioUnitario: z.coerce.number().min(0, 'Precio inválido')
});

export const cotizacionSchema = z
	.object({
		clienteId: z.string().min(1, 'Selecciona un cliente'),
		fecha: z.string().min(1, 'Fecha requerida'),
		vencimiento: z.string().min(1, 'La fecha de vencimiento es requerida'),
		fechaInicioEstimada: z.string().min(1, 'La fecha de inicio estimada es requerida'),
		notas: z
			.string()
			.trim()
			.optional()
			.transform((v) => (v ? v : null)),
		conceptos: z.array(conceptoSchema).min(1, 'Agrega al menos un concepto'),
		intent: z.enum(['borrador', 'enviar'])
	})
	.superRefine((data, ctx) => {
		if (data.vencimiento && data.fecha && data.vencimiento < data.fecha) {
			ctx.addIssue({
				code: 'custom',
				path: ['vencimiento'],
				message: 'El vencimiento no puede ser anterior a la fecha de la cotización'
			});
		}
		if (data.fechaInicioEstimada && data.fecha && data.fechaInicioEstimada < data.fecha) {
			ctx.addIssue({
				code: 'custom',
				path: ['fechaInicioEstimada'],
				message: 'El inicio estimado no puede ser anterior a la fecha de la cotización'
			});
		}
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
	const conceptoMsgs = Object.entries(errors)
		.filter(([k]) => k.startsWith('conceptos'))
		.map(([, msg]) => msg);
	if (conceptoMsgs.length && !errors.conceptos) {
		errors.conceptos = [...new Set(conceptoMsgs)].join(' · ');
	}
	return errors;
}

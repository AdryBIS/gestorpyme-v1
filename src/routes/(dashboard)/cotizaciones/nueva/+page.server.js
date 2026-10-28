import { fail, redirect } from '@sveltejs/kit';
import prisma from '#lib/prisma.js';
import { siguienteNumeroCotizacion } from '#lib/cotizacion/numero.js';
import { cotizacionSchema, zodErrorsToObject } from '#lib/validations/cotizacion.js';
import { enviarCotizacionPorEmail } from '#lib/email/enviarCotizacion.js';

const IVA_TASA = 0.16;

export async function load() {
	const [clientes, numero] = await Promise.all([
		prisma.cliente.findMany({
			where: { activo: true },
			orderBy: { nombre: 'asc' }
		}),
		siguienteNumeroCotizacion()
	]);

	const hoy = new Date().toISOString().slice(0, 10);

	return {
		numero,
		clientes: clientes.map((c) => ({
			id: c.id,
			nombre: c.nombre,
			empresa: c.empresa,
			correo: c.correo
		})),
		defaults: {
			fecha: hoy,
			vencimiento: ''
		}
	};
}

export const actions = {
	guardar: async ({ request }) => {
		const formData = await request.formData();
		const intent = String(formData.get('intent') ?? 'borrador');
		const clienteId = String(formData.get('clienteId') ?? '');
		const fecha = String(formData.get('fecha') ?? '');
		const vencimiento = String(formData.get('vencimiento') ?? '');
		const notas = String(formData.get('notas') ?? '');

		let conceptosRaw = [];
		try {
			conceptosRaw = JSON.parse(String(formData.get('conceptos') ?? '[]'));
		} catch {
			return fail(400, {
				errors: { conceptos: 'Conceptos inválidos' },
				values: { clienteId, fecha, vencimiento, notas, intent }
			});
		}

		const conceptos = conceptosRaw.map((c) => ({
			descripcion: String(c.descripcion ?? ''),
			cantidad: Number(c.cantidad ?? 0),
			precioUnitario: Number(c.precioUnitario ?? c.precio ?? 0)
		}));

		const parsed = cotizacionSchema.safeParse({
			clienteId,
			fecha,
			vencimiento,
			notas,
			conceptos,
			intent: intent === 'enviar' ? 'enviar' : 'borrador'
		});

		if (!parsed.success) {
			return fail(400, {
				errors: zodErrorsToObject(parsed.error),
				values: { clienteId, fecha, vencimiento, notas, intent, conceptos }
			});
		}

		const data = parsed.data;
		const estado = data.intent === 'enviar' ? 'ENVIADA' : 'BORRADOR';

		const lineas = data.conceptos.map((c) => {
			const subtotal = Number((c.cantidad * c.precioUnitario).toFixed(2));
			return { ...c, subtotal };
		});
		const subtotal = Number(lineas.reduce((acc, l) => acc + l.subtotal, 0).toFixed(2));
		const iva = Number((subtotal * IVA_TASA).toFixed(2));
		const total = Number((subtotal + iva).toFixed(2));

		const numero = await siguienteNumeroCotizacion();

		let cotizacion;
		try {
			cotizacion = await prisma.$transaction(async (tx) => {
				const creada = await tx.cotizacion.create({
					data: {
						numero,
						clienteId: data.clienteId,
						estado,
						fecha: new Date(data.fecha),
						vencimiento: data.vencimiento ? new Date(data.vencimiento) : null,
						subtotal,
						iva,
						total,
						notas: data.notas,
						conceptos: {
							create: lineas.map((l) => ({
								descripcion: l.descripcion,
								cantidad: l.cantidad,
								precioUnitario: l.precioUnitario,
								subtotal: l.subtotal
							}))
						}
					},
					include: { cliente: true, conceptos: true }
				});

				await tx.historialCot.create({
					data: {
						cotizacionId: creada.id,
						estadoAnterior: null,
						estadoNuevo: estado,
						nota: data.intent === 'enviar' ? 'Cotización enviada al crear' : 'Borrador creado'
					}
				});

				return creada;
			});
		} catch (err) {
			console.error('[cotizaciones] guardar', err);
			return fail(500, {
				errors: { _form: 'No se pudo guardar la cotización' },
				values: { clienteId, fecha, vencimiento, notas, intent, conceptos }
			});
		}

		if (estado === 'ENVIADA' && cotizacion.cliente) {
			await enviarCotizacionPorEmail({
				clienteNombre: cotizacion.cliente.nombre,
				clienteCorreo: cotizacion.cliente.correo,
				numero: cotizacion.numero,
				total,
				conceptos: lineas
			});
		}

		throw redirect(303, `/cotizaciones/${cotizacion.id}`);
	}
};

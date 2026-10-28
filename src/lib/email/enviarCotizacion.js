import { Resend } from 'resend';

/**
 * Envía la cotización al correo del cliente cuando pasa a ENVIADA.
 * Si faltan keys de Resend, solo registra un warning y no rompe el flujo.
 *
 * @param {{
 *   clienteNombre: string,
 *   clienteCorreo: string,
 *   numero: string,
 *   total: number,
 *   conceptos: Array<{ descripcion: string, cantidad: number, precioUnitario: number, subtotal: number }>
 * }} payload
 */
export async function enviarCotizacionPorEmail(payload) {
	const apiKey = process.env.RESEND_API_KEY;
	const from = process.env.FROM_EMAIL;

	if (!apiKey || !from) {
		console.warn(
			'[resend] RESEND_API_KEY o FROM_EMAIL no configurados; se omite el envío de correo.'
		);
		return { sent: false, reason: 'missing_env' };
	}

	const resend = new Resend(apiKey);
	const filas = payload.conceptos
		.map(
			(c) =>
				`<tr>
					<td style="padding:6px;border-bottom:1px solid #eee">${c.descripcion}</td>
					<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${c.cantidad}</td>
					<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${c.precioUnitario.toFixed(2)}</td>
					<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${c.subtotal.toFixed(2)}</td>
				</tr>`
		)
		.join('');

	const html = `
		<div style="font-family:sans-serif;color:#111">
			<p>Hola ${payload.clienteNombre},</p>
			<p>Te enviamos la cotización <strong>${payload.numero}</strong>.</p>
			<table style="width:100%;border-collapse:collapse;margin:16px 0">
				<thead>
					<tr>
						<th align="left">Concepto</th>
						<th align="right">Cant.</th>
						<th align="right">P. unit.</th>
						<th align="right">Subtotal</th>
					</tr>
				</thead>
				<tbody>${filas}</tbody>
			</table>
			<p><strong>Total: $${payload.total.toFixed(2)} MXN</strong> (IVA incluido)</p>
			<p>Saludos,<br/>GestorPyme</p>
		</div>
	`;

	const { error } = await resend.emails.send({
		from,
		to: payload.clienteCorreo,
		subject: `Cotización ${payload.numero} — GestorPyme`,
		html
	});

	if (error) {
		console.error('[resend] Error al enviar cotización:', error);
		return { sent: false, reason: error.message ?? 'send_error' };
	}

	return { sent: true };
}

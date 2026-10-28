import { Resend } from 'resend';

/**
 * Recordatorio de cobranza al cliente.
 * @param {{
 *   clienteNombre: string,
 *   clienteCorreo: string,
 *   numero: string,
 *   saldoPendiente: number,
 *   diasTranscurridos: number
 * }} payload
 */
export async function enviarRecordatorioCobranza(payload) {
	const apiKey = process.env.RESEND_API_KEY;
	const from = process.env.FROM_EMAIL;

	if (!apiKey || !from) {
		console.warn(
			'[resend] RESEND_API_KEY o FROM_EMAIL no configurados; se omite el recordatorio.'
		);
		return { sent: false, reason: 'missing_env' };
	}

	const resend = new Resend(apiKey);
	const html = `
		<div style="font-family:sans-serif;color:#111">
			<p>Hola ${payload.clienteNombre},</p>
			<p>Te recordamos que la cotización <strong>${payload.numero}</strong> tiene un saldo pendiente.</p>
			<p><strong>Saldo pendiente:</strong> $${payload.saldoPendiente.toFixed(2)} MXN</p>
			<p>Han transcurrido <strong>${payload.diasTranscurridos}</strong> días desde la fecha de la cotización.</p>
			<p>Quedamos atentos a tu pago.<br/>GestorPyme</p>
		</div>
	`;

	const { error } = await resend.emails.send({
		from,
		to: payload.clienteCorreo,
		subject: `Recordatorio de pago — ${payload.numero}`,
		html
	});

	if (error) {
		console.error('[resend] Error al enviar recordatorio:', error);
		return { sent: false, reason: error.message ?? 'send_error' };
	}

	return { sent: true };
}

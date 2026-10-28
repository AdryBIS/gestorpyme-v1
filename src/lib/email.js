import { Resend } from 'resend';
import { adjuntoLogoInline } from '#lib/emailLogo.js';

/**
 * Mensaje seguro para UI / historial (sin detalles técnicos).
 */
export const MSG_ERROR_CORREO = 'Error al enviar correo';

/**
 * Envía un correo transaccional con Resend.
 * Lee process.env (dotenv en local / Environment en Render).
 * Incrusta el logo de marca como imagen inline (CID) cuando existe en disco.
 *
 * @param {{ to: string, subject: string, html: string }} opts
 * @returns {Promise<{ ok: true, id: string } | { ok: false, error: string }>}
 */
export async function sendEmail({ to, subject, html }) {
	const apiKey = process.env.RESEND_API_KEY || '';
	const from = process.env.FROM_EMAIL || '';

	if (!apiKey || !from) {
		console.warn('[Resend] RESEND_API_KEY o FROM_EMAIL no configurados; se omite el envío.');
		return { ok: false, error: 'missing_env' };
	}

	try {
		const resend = new Resend(apiKey);
		const logoAdjunto = adjuntoLogoInline();
		/** @type {Record<string, unknown>} */
		const payload = {
			from,
			to: [to],
			subject,
			html
		};

		if (logoAdjunto) {
			payload.attachments = [logoAdjunto];
		}

		const { data, error } = await resend.emails.send(/** @type {any} */ (payload));

		if (error) {
			console.error('[Resend] Error al enviar:', error);
			return { ok: false, error: error.message ?? String(error) };
		}

		console.log('[Resend] Correo enviado. ID:', data?.id);
		return { ok: true, id: data?.id ?? '' };
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		console.error('[Resend] Excepción:', err);
		return { ok: false, error: message };
	}
}

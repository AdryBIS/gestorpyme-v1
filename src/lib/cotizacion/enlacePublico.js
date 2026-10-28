import { createHmac, timingSafeEqual } from 'node:crypto';

function secreto() {
	return (
		process.env.COTIZACION_SHARE_SECRET ||
		process.env.CLERK_SECRET_KEY ||
		'gestorpyme-dev-share'
	);
}

/**
 * Firma corta para enlaces públicos de cotización (correo → vista web).
 * @param {string} cotizacionId
 */
export function firmarCotizacion(cotizacionId) {
	return createHmac('sha256', secreto()).update(cotizacionId).digest('hex').slice(0, 32);
}

/**
 * @param {string} cotizacionId
 * @param {string | null | undefined} firma
 */
export function firmaValida(cotizacionId, firma) {
	if (!firma || typeof firma !== 'string') return false;
	const esperada = firmarCotizacion(cotizacionId);
	try {
		const a = Buffer.from(esperada);
		const b = Buffer.from(firma);
		return a.length === b.length && timingSafeEqual(a, b);
	} catch {
		return false;
	}
}

/**
 * Base pública de la app.
 * Prioriza el origen de la petición actual (evita PUBLIC_APP_URL viejo / servicio suspendido).
 *
 * @param {URL | string | null | undefined} [requestUrl]
 */
export function appBaseUrl(requestUrl) {
	if (requestUrl) {
		try {
			const u = typeof requestUrl === 'string' ? new URL(requestUrl) : requestUrl;
			if (u.origin && u.origin !== 'null') return u.origin.replace(/\/$/, '');
		} catch {
			/* ignore */
		}
	}

	const raw =
		process.env.PUBLIC_APP_URL ||
		process.env.RENDER_EXTERNAL_URL ||
		process.env.ORIGIN ||
		'';
	return String(raw).replace(/\/$/, '');
}

/**
 * URL pública para el CTA del correo ("Ver cotización").
 * @param {string} cotizacionId
 * @param {URL | string | null | undefined} [requestUrl]
 * @returns {string | null}
 */
export function urlVerCotizacion(cotizacionId, requestUrl) {
	const base = appBaseUrl(requestUrl);
	if (!base) return null;
	const s = firmarCotizacion(cotizacionId);
	return `${base}/ver-cotizacion/${cotizacionId}?s=${s}`;
}

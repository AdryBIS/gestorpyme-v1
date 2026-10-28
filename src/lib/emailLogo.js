import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { datosDespacho, logoUrlPublica } from '#lib/despacho.js';

/** Content-ID para incrustar el logo en el HTML del correo (`cid:...`). */
export const LOGO_CID = 'logo-norte-macha';

/**
 * Busca el archivo local del logo (mismo criterio que el PDF).
 * @returns {{ path: string, filename: string, contentBase64: string } | null}
 */
export function cargarLogoLocal() {
	const despacho = datosDespacho();
	const candidatos = [
		despacho.logoPath,
		join(process.cwd(), 'static', 'logo-despacho.jpg'),
		join(process.cwd(), 'static', 'logo-despacho.jpeg'),
		join(process.cwd(), 'static', 'logo-despacho.png'),
		join(process.cwd(), 'build', 'client', 'logo-despacho.jpg'),
		join(process.cwd(), 'build', 'client', 'logo-despacho.png'),
		join(process.cwd(), 'logo-despacho.jpg'),
		join(process.cwd(), 'logo-despacho.png')
	].filter(Boolean);

	for (const p of candidatos) {
		try {
			if (!existsSync(p)) continue;
			const buf = readFileSync(p);
			const lower = p.toLowerCase();
			const filename = lower.endsWith('.png')
				? 'logo-despacho.png'
				: 'logo-despacho.jpg';
			return {
				path: p,
				filename,
				contentBase64: buf.toString('base64')
			};
		} catch {
			/* ignore */
		}
	}

	return null;
}

/**
 * src del <img> en plantillas: CID si hay archivo local, si no URL pública.
 */
export function logoSrcParaEmail() {
	if (cargarLogoLocal()) return `cid:${LOGO_CID}`;
	return logoUrlPublica() || '';
}

/**
 * Adjunto inline para Resend (si hay logo local).
 * @returns {{ filename: string, content: string, contentId: string } | null}
 */
export function adjuntoLogoInline() {
	const logo = cargarLogoLocal();
	if (!logo) return null;
	return {
		filename: logo.filename,
		content: logo.contentBase64,
		contentId: LOGO_CID
	};
}

/**
 * Datos del despacho para correos, recordatorios y PDF.
 * Configura en .env / Render (opcionales).
 */
export function datosDespacho() {
	return {
		nombre: process.env.DESPACHO_NOMBRE || 'Norte Macha',
		rfc: process.env.DESPACHO_RFC || '',
		banco: process.env.DESPACHO_BANCO || '',
		clabe: process.env.DESPACHO_CLABE || '',
		beneficiario: process.env.DESPACHO_BENEFICIARIO || '',
		contactoEmail: process.env.FROM_EMAIL || '',
		/** Ruta absoluta o relativa a un PNG/JPEG local; también DESPACHO_LOGO_URL */
		logoPath: process.env.DESPACHO_LOGO_PATH || '',
		logoUrl: process.env.DESPACHO_LOGO_URL || '',
		appUrl: (process.env.PUBLIC_APP_URL || '').replace(/\/$/, '')
	};
}

/**
 * URL pública del logo para HTML de correos (clientes de mail no ven paths locales).
 * @param {ReturnType<typeof datosDespacho>} [d]
 */
export function logoUrlPublica(d = datosDespacho()) {
	if (d.logoUrl) return d.logoUrl;
	if (d.appUrl) return `${d.appUrl}/logo-despacho.jpg`;
	return '';
}

/**
 * @param {ReturnType<typeof datosDespacho>} d
 */
export function tieneDatosTransferencia(d) {
	return Boolean(d.banco || d.clabe || d.beneficiario);
}

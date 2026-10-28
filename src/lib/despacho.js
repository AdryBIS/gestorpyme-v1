/**
 * Datos del despacho para correos, recordatorios y PDF.
 * Configura en .env / Render (opcionales).
 */
export function datosDespacho() {
	return {
		nombre: process.env.DESPACHO_NOMBRE || 'GestorPyme',
		rfc: process.env.DESPACHO_RFC || '',
		banco: process.env.DESPACHO_BANCO || '',
		clabe: process.env.DESPACHO_CLABE || '',
		beneficiario: process.env.DESPACHO_BENEFICIARIO || '',
		contactoEmail: process.env.FROM_EMAIL || ''
	};
}

/**
 * @param {ReturnType<typeof datosDespacho>} d
 */
export function tieneDatosTransferencia(d) {
	return Boolean(d.banco || d.clabe || d.beneficiario);
}

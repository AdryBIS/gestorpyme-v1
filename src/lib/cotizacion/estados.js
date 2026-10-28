/** @typedef {'BORRADOR'|'ENVIADA'|'APROBADA'|'RECHAZADA'|'FACTURADA'|'PAGADA'} EstadoCot */

/** Transiciones permitidas de estado */
export const TRANSICIONES = {
	BORRADOR: ['ENVIADA', 'RECHAZADA'],
	ENVIADA: ['APROBADA', 'RECHAZADA', 'BORRADOR'],
	// FACTURADA solo automática al liquidar pagos al 100%
	APROBADA: ['RECHAZADA'],
	RECHAZADA: ['BORRADOR'],
	FACTURADA: [],
	// Legacy: cotizaciones liquidadas antes del cambio de flujo
	PAGADA: []
};

/** Estados en los que se puede registrar un pago */
export const ESTADOS_PAGABLES = /** @type {const} */ (['APROBADA']);

/** Colores Tailwind para badges — alineados a paleta Norte Macha */
export const BADGE_ESTADO = {
	BORRADOR: 'bg-brand-cyan-soft text-brand-cyan-dark',
	ENVIADA: 'bg-amber-100 text-amber-900',
	APROBADA: 'bg-emerald-100 text-emerald-800',
	RECHAZADA: 'bg-brand-red-soft text-brand-red-dark',
	FACTURADA: 'bg-stone-200 text-stone-800',
	PAGADA: 'bg-neutral-200 text-neutral-700'
};

export const ESTADOS = Object.keys(TRANSICIONES);

/**
 * Cotización ya liquidada (sin más pagos).
 * @param {string} estado
 */
export function estaLiquidada(estado) {
	return estado === 'FACTURADA' || estado === 'PAGADA';
}

/**
 * @param {string} desde
 * @param {string} hacia
 */
export function puedeTransicionar(desde, hacia) {
	return (TRANSICIONES[desde] ?? []).includes(hacia);
}

/**
 * @param {string} estado
 */
export function transicionesDesde(estado) {
	return TRANSICIONES[estado] ?? [];
}

/**
 * @param {string} estado
 */
export function puedeRegistrarPago(estado) {
	return ESTADOS_PAGABLES.includes(/** @type {'APROBADA'} */ (estado));
}

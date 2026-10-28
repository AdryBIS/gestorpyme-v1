/** @typedef {'BORRADOR'|'ENVIADA'|'APROBADA'|'RECHAZADA'|'FACTURADA'|'PAGADA'} EstadoCot */

/** Transiciones permitidas de estado */
export const TRANSICIONES = {
	BORRADOR: ['ENVIADA', 'RECHAZADA'],
	ENVIADA: ['APROBADA', 'RECHAZADA', 'BORRADOR'],
	APROBADA: ['FACTURADA', 'RECHAZADA'],
	// Excel US-010: Rechazada y Pagada no cambian de estado
	RECHAZADA: [],
	FACTURADA: ['PAGADA'],
	PAGADA: []
};

/** Colores Tailwind para badges (US-011) */
export const BADGE_ESTADO = {
	BORRADOR: 'bg-blue-100 text-blue-800',
	ENVIADA: 'bg-amber-100 text-amber-800',
	APROBADA: 'bg-green-100 text-green-800',
	RECHAZADA: 'bg-red-100 text-red-800',
	FACTURADA: 'bg-purple-100 text-purple-800',
	PAGADA: 'bg-slate-200 text-slate-700'
};

export const ESTADOS = Object.keys(TRANSICIONES);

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

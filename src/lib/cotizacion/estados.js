/** @typedef {'BORRADOR'|'ENVIADA'|'APROBADA'|'RECHAZADA'|'FACTURADA'|'PAGADA'} EstadoCot */

/** Transiciones permitidas de estado */
export const TRANSICIONES = {
	BORRADOR: ['ENVIADA', 'RECHAZADA'],
	ENVIADA: ['APROBADA', 'RECHAZADA', 'BORRADOR'],
	APROBADA: ['FACTURADA', 'RECHAZADA'],
	RECHAZADA: ['BORRADOR'],
	FACTURADA: ['PAGADA'],
	PAGADA: []
};

/** Colores Tailwind para badges */
export const BADGE_ESTADO = {
	BORRADOR: 'bg-slate-100 text-slate-700',
	ENVIADA: 'bg-amber-100 text-amber-800',
	APROBADA: 'bg-green-100 text-green-800',
	RECHAZADA: 'bg-red-100 text-red-800',
	FACTURADA: 'bg-purple-100 text-purple-800',
	PAGADA: 'bg-teal-100 text-teal-800'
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

import { cargarReporteMes } from '#lib/reportes/datosMes.js';

export async function load({ url }) {
	return cargarReporteMes(url.searchParams.get('mes'));
}

import { error } from '@sveltejs/kit';
import { cargarReporteMes } from '#lib/reportes/datosMes.js';
import { generarExcelReporteMes } from '#lib/reportes/excelMes.js';

export async function GET({ url }) {
	const data = await cargarReporteMes(url.searchParams.get('mes'));

	if (!data.filas.length) {
		throw error(404, 'No hay datos para exportar en este mes');
	}

	try {
		const buffer = await generarExcelReporteMes(data);
		const marca = (data.despacho?.nombre || 'norte-macha').replace(/\s+/g, '-').toLowerCase();
		const filename = `reporte-${data.mes}-${marca}.xlsx`;
		const body = new Uint8Array(buffer);

		return new Response(body, {
			headers: {
				'Content-Type':
					'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
				'Content-Disposition': `attachment; filename="${filename}"`,
				'Content-Length': String(body.byteLength)
			}
		});
	} catch (err) {
		console.error('[reportes] excel', err);
		throw error(500, 'No se pudo generar el Excel');
	}
}

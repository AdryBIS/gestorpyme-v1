import ExcelJS from 'exceljs';
import { datosDespacho } from '#lib/despacho.js';
import { cargarLogoLocal } from '#lib/emailLogo.js';

/**
 * @param {{
 *   mesLabel: string,
 *   mes: string,
 *   filas: Array<{
 *     clienteNombre: string,
 *     clienteEmpresa: string | null,
 *     numCotizaciones: number,
 *     montoTotal: number,
 *     montoCobrado: number,
 *     porcentaje: number
 *   }>,
 *   numCotizaciones: number,
 *   totalMes: number,
 *   totalCobrado: number
 * }} data
 * @returns {Promise<Buffer>}
 */
export async function generarExcelReporteMes(data) {
	const despacho = datosDespacho();
	const workbook = new ExcelJS.Workbook();
	workbook.creator = despacho.nombre || 'Norte Macha';
	workbook.created = new Date();

	const sheet = workbook.addWorksheet('Reporte', {
		views: [{ showGridLines: false }]
	});

	sheet.columns = [
		{ key: 'cliente', width: 28 },
		{ key: 'empresa', width: 24 },
		{ key: 'num', width: 16 },
		{ key: 'total', width: 16 },
		{ key: 'cobrado', width: 16 },
		{ key: 'pct', width: 12 }
	];

	// Fila 1–3: marca
	sheet.mergeCells('A1:F1');
	sheet.mergeCells('A2:F2');
	sheet.mergeCells('A3:F3');

	const logo = cargarLogoLocal();
	if (logo) {
		const imageId = workbook.addImage({
			buffer: Buffer.from(logo.contentBase64, 'base64'),
			extension: logo.filename.endsWith('.png') ? 'png' : 'jpeg'
		});
		sheet.addImage(imageId, {
			tl: { col: 0, row: 0 },
			ext: { width: 64, height: 64 }
		});
		sheet.getRow(1).height = 28;
		sheet.getRow(2).height = 18;
		sheet.getRow(3).height = 12;
	}

	const title = sheet.getCell('B1');
	title.value = (despacho.nombre || 'Norte Macha').toUpperCase();
	title.font = { name: 'Arial', size: 18, bold: true, color: { argb: 'FF0A0A0A' } };
	title.alignment = { vertical: 'middle' };

	const subtitle = sheet.getCell('B2');
	subtitle.value = 'Salsa Macha · Gestión · Reporte mensual';
	subtitle.font = { name: 'Arial', size: 11, color: { argb: 'FF0E7490' } };

	// Barra roja
	sheet.mergeCells('A4:F4');
	const bar = sheet.getCell('A4');
	bar.fill = {
		type: 'pattern',
		pattern: 'solid',
		fgColor: { argb: 'FFE11D2E' }
	};
	sheet.getRow(4).height = 8;

	// Meta
	sheet.mergeCells('A5:F5');
	sheet.getCell('A5').value = `Periodo: ${data.mesLabel}`;
	sheet.getCell('A5').font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FF1C1C1C' } };

	let metaRow = 6;
	if (despacho.rfc) {
		sheet.mergeCells(`A${metaRow}:F${metaRow}`);
		sheet.getCell(`A${metaRow}`).value = `RFC: ${despacho.rfc}`;
		sheet.getCell(`A${metaRow}`).font = { name: 'Arial', size: 10, color: { argb: 'FF8A847C' } };
		metaRow += 1;
	}
	if (despacho.contactoEmail) {
		sheet.mergeCells(`A${metaRow}:F${metaRow}`);
		sheet.getCell(`A${metaRow}`).value = `Contacto: ${despacho.contactoEmail}`;
		sheet.getCell(`A${metaRow}`).font = { name: 'Arial', size: 10, color: { argb: 'FF8A847C' } };
		metaRow += 1;
	}
	sheet.mergeCells(`A${metaRow}:F${metaRow}`);
	sheet.getCell(`A${metaRow}`).value = `Generado: ${new Date().toLocaleString('es-MX')}`;
	sheet.getCell(`A${metaRow}`).font = { name: 'Arial', size: 10, color: { argb: 'FF8A847C' } };
	metaRow += 2;

	const headerRowIdx = metaRow;
	const headers = [
		'Cliente',
		'Empresa',
		'# Cotizaciones',
		'Monto total',
		'Monto cobrado',
		'% del mes'
	];
	const headerRow = sheet.getRow(headerRowIdx);
	headers.forEach((h, i) => {
		const cell = headerRow.getCell(i + 1);
		cell.value = h;
		cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
		cell.fill = {
			type: 'pattern',
			pattern: 'solid',
			fgColor: { argb: 'FFE11D2E' }
		};
		cell.alignment = {
			vertical: 'middle',
			horizontal: i >= 2 ? 'right' : 'left'
		};
		cell.border = {
			bottom: { style: 'thin', color: { argb: 'FFB41220' } }
		};
	});
	headerRow.height = 22;

	let rowIdx = headerRowIdx + 1;
	for (const [i, f] of data.filas.entries()) {
		const row = sheet.getRow(rowIdx);
		row.values = [
			f.clienteNombre,
			f.clienteEmpresa ?? '',
			f.numCotizaciones,
			Number(f.montoTotal.toFixed(2)),
			Number(f.montoCobrado.toFixed(2)),
			Number(f.porcentaje.toFixed(1)) / 100
		];
		row.eachCell((cell, col) => {
			cell.font = { name: 'Arial', size: 10, color: { argb: 'FF1C1C1C' } };
			cell.alignment = { vertical: 'middle', horizontal: col >= 3 ? 'right' : 'left' };
			if (i % 2 === 1) {
				cell.fill = {
					type: 'pattern',
					pattern: 'solid',
					fgColor: { argb: 'FFF6F3EF' }
				};
			}
			cell.border = {
				bottom: { style: 'hair', color: { argb: 'FFE7E2DB' } }
			};
		});
		row.getCell(4).numFmt = '"$"#,##0.00';
		row.getCell(5).numFmt = '"$"#,##0.00';
		row.getCell(6).numFmt = '0.0%';
		rowIdx += 1;
	}

	rowIdx += 1;
	sheet.mergeCells(`A${rowIdx}:F${rowIdx}`);
	const totTitle = sheet.getCell(`A${rowIdx}`);
	totTitle.value = 'RESUMEN';
	totTitle.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFB41220' } };
	totTitle.fill = {
		type: 'pattern',
		pattern: 'solid',
		fgColor: { argb: 'FFFDE8EA' }
	};
	rowIdx += 1;

	const resumen = [
		['Cotizaciones', data.numCotizaciones],
		['Monto total', data.totalMes],
		['Cobrado en el mes', data.totalCobrado]
	];
	for (const [label, value] of resumen) {
		sheet.getCell(`A${rowIdx}`).value = label;
		sheet.getCell(`A${rowIdx}`).font = { name: 'Arial', size: 10, bold: true };
		sheet.getCell(`A${rowIdx}`).fill = {
			type: 'pattern',
			pattern: 'solid',
			fgColor: { argb: 'FFFDE8EA' }
		};
		sheet.mergeCells(`B${rowIdx}:C${rowIdx}`);
		const valCell = sheet.getCell(`B${rowIdx}`);
		valCell.value = typeof value === 'number' && label !== 'Cotizaciones' ? value : value;
		if (label !== 'Cotizaciones') valCell.numFmt = '"$"#,##0.00';
		valCell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFE11D2E' } };
		valCell.fill = {
			type: 'pattern',
			pattern: 'solid',
			fgColor: { argb: 'FFFDE8EA' }
		};
		rowIdx += 1;
	}

	rowIdx += 1;
	sheet.mergeCells(`A${rowIdx}:F${rowIdx}`);
	sheet.getCell(`A${rowIdx}`).value = `Artesanal · Chihuahua · ${despacho.nombre || 'Norte Macha'}`;
	sheet.getCell(`A${rowIdx}`).font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF8A847C' } };

	const buffer = await workbook.xlsx.writeBuffer();
	return Buffer.from(buffer);
}

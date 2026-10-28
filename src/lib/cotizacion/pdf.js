import { createRequire } from 'node:module';
import { datosDespacho } from '#lib/despacho.js';

const require = createRequire(import.meta.url);
/** @type {typeof import('pdfkit')} */
const PDFDocument = require('pdfkit');

/** @param {number} n */
function money(n) {
	const v = Number(n) || 0;
	return (
		'$' +
		v.toLocaleString('en-US', {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		})
	);
}

/**
 * pdfkit (WinAnsi) no soporta muchos caracteres Unicode.
 * @param {unknown} value
 */
function safe(value) {
	return String(value ?? '')
		.replace(/[\u2013\u2014\u2212]/g, '-') // en/em dash, minus
		.replace(/[\u00A0\u202F\u2009]/g, ' ') // nbsp / narrow spaces
		.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
}

/** @param {Date | string | null | undefined} d */
function fechaCorta(d) {
	if (!d) return '-';
	const dt = new Date(d);
	if (Number.isNaN(dt.getTime())) return '-';
	const dd = String(dt.getDate()).padStart(2, '0');
	const mm = String(dt.getMonth() + 1).padStart(2, '0');
	const yyyy = dt.getFullYear();
	return `${dd}/${mm}/${yyyy}`;
}

/**
 * Genera un PDF de cotización en memoria (no se guarda en DB).
 *
 * @param {{
 *   cotizacion: {
 *     numero: string,
 *     estado: string,
 *     fecha: Date | string,
 *     vencimiento?: Date | string | null,
 *     subtotal: number,
 *     iva: number,
 *     total: number,
 *     notas?: string | null
 *   },
 *   cliente: {
 *     nombre: string,
 *     empresa?: string | null,
 *     rfc?: string | null,
 *     correo: string,
 *     telefono?: string | null,
 *     direccion?: string | null
 *   },
 *   conceptos: Array<{
 *     descripcion: string,
 *     cantidad: number,
 *     precioUnitario: number,
 *     subtotal: number
 *   }>
 * }} args
 * @returns {Promise<Buffer>}
 */
export function generarPdfCotizacion({ cotizacion, cliente, conceptos }) {
	const despacho = datosDespacho();

	return new Promise((resolve, reject) => {
		try {
			const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
			/** @type {Buffer[]} */
			const chunks = [];
			doc.on('data', (c) => chunks.push(c));
			doc.on('end', () => resolve(Buffer.concat(chunks)));
			doc.on('error', reject);

			doc.fillColor('#312e81').fontSize(20).text(safe(despacho.nombre));
			doc.fillColor('#64748b').fontSize(10);
			if (despacho.rfc) doc.text(safe(`RFC: ${despacho.rfc}`));
			if (despacho.contactoEmail) doc.text(safe(despacho.contactoEmail));
			doc.moveDown(0.5);

			doc.fillColor('#0f172a').fontSize(16).text(safe(`Cotizacion ${cotizacion.numero}`));
			doc.fillColor('#64748b').fontSize(10);
			doc.text(safe(`Estado: ${cotizacion.estado}`));
			doc.text(safe(`Fecha: ${fechaCorta(cotizacion.fecha)}`));
			if (cotizacion.vencimiento) {
				doc.text(safe(`Vigencia: ${fechaCorta(cotizacion.vencimiento)}`));
			}
			doc.moveDown();

			doc.fillColor('#0f172a').fontSize(12).text('Cliente');
			doc.fillColor('#334155').fontSize(10);
			doc.text(safe(cliente.nombre));
			if (cliente.empresa) doc.text(safe(cliente.empresa));
			if (cliente.rfc) doc.text(safe(`RFC: ${cliente.rfc}`));
			doc.text(safe(cliente.correo));
			if (cliente.telefono) doc.text(safe(cliente.telefono));
			if (cliente.direccion) doc.text(safe(cliente.direccion));
			doc.moveDown();

			const startX = 50;
			const colDesc = startX;
			const colCant = 300;
			const colPrecio = 360;
			const colSub = 450;
			let y = doc.y;

			doc.fillColor('#475569').fontSize(9).font('Helvetica-Bold');
			doc.text('Descripcion', colDesc, y, { width: 240 });
			doc.text('Cant.', colCant, y, { width: 50, align: 'right' });
			doc.text('P. unit.', colPrecio, y, { width: 70, align: 'right' });
			doc.text('Subtotal', colSub, y, { width: 80, align: 'right' });
			y += 16;
			doc.moveTo(startX, y).lineTo(550, y).strokeColor('#cbd5e1').stroke();
			y += 8;

			doc.font('Helvetica').fillColor('#0f172a').fontSize(9);
			for (const c of conceptos) {
				if (y > 700) {
					doc.addPage();
					y = 50;
				}
				const desc = safe(c.descripcion);
				const h = Math.max(doc.heightOfString(desc, { width: 240 }), 12);
				doc.text(desc, colDesc, y, { width: 240 });
				doc.text(safe(String(c.cantidad)), colCant, y, { width: 50, align: 'right' });
				doc.text(money(c.precioUnitario), colPrecio, y, { width: 70, align: 'right' });
				doc.text(money(c.subtotal), colSub, y, { width: 80, align: 'right' });
				y += h + 10;
			}

			doc.y = y + 8;
			doc.fillColor('#64748b').fontSize(10);
			doc.text(`Subtotal: ${money(cotizacion.subtotal)}`, { align: 'right' });
			doc.text(`IVA (16%): ${money(cotizacion.iva)}`, { align: 'right' });
			doc.fillColor('#312e81').fontSize(12).font('Helvetica-Bold');
			doc.text(`Total: ${money(cotizacion.total)}`, { align: 'right' });
			doc.font('Helvetica');

			if (cotizacion.notas) {
				doc.moveDown();
				doc.fillColor('#0f172a').fontSize(11).text('Notas');
				doc.fillColor('#475569').fontSize(9).text(safe(cotizacion.notas), { width: 500 });
			}

			doc.end();
		} catch (err) {
			reject(err);
		}
	});
}

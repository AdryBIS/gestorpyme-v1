import PDFDocument from 'pdfkit';
import { datosDespacho } from '#lib/despacho.js';

/** @param {number} n */
function money(n) {
	return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
}

/** @param {Date | string | null | undefined} d */
function fechaCorta(d) {
	if (!d) return '—';
	return new Date(d).toLocaleDateString('es-MX', {
		year: 'numeric',
		month: 'short',
		day: 'numeric'
	});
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
		const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
		/** @type {Buffer[]} */
		const chunks = [];
		doc.on('data', (c) => chunks.push(c));
		doc.on('end', () => resolve(Buffer.concat(chunks)));
		doc.on('error', reject);

		doc.fillColor('#312e81').fontSize(20).text(despacho.nombre, { continued: false });
		doc.fillColor('#64748b').fontSize(10);
		if (despacho.rfc) doc.text(`RFC: ${despacho.rfc}`);
		if (despacho.contactoEmail) doc.text(despacho.contactoEmail);
		doc.moveDown(0.5);

		doc.fillColor('#0f172a').fontSize(16).text(`Cotización ${cotizacion.numero}`);
		doc.fillColor('#64748b').fontSize(10);
		doc.text(`Estado: ${cotizacion.estado}`);
		doc.text(`Fecha: ${fechaCorta(cotizacion.fecha)}`);
		if (cotizacion.vencimiento) doc.text(`Vigencia: ${fechaCorta(cotizacion.vencimiento)}`);
		doc.moveDown();

		doc.fillColor('#0f172a').fontSize(12).text('Cliente');
		doc.fillColor('#334155').fontSize(10);
		doc.text(cliente.nombre);
		if (cliente.empresa) doc.text(cliente.empresa);
		if (cliente.rfc) doc.text(`RFC: ${cliente.rfc}`);
		doc.text(cliente.correo);
		if (cliente.telefono) doc.text(cliente.telefono);
		if (cliente.direccion) doc.text(cliente.direccion);
		doc.moveDown();

		const startX = 50;
		const colDesc = startX;
		const colCant = 300;
		const colPrecio = 360;
		const colSub = 450;
		let y = doc.y;

		doc.fillColor('#475569').fontSize(9).font('Helvetica-Bold');
		doc.text('Descripción', colDesc, y, { width: 240 });
		doc.text('Cant.', colCant, y, { width: 50, align: 'right' });
		doc.text('P. unit.', colPrecio, y, { width: 70, align: 'right' });
		doc.text('Subtotal', colSub, y, { width: 80, align: 'right' });
		y += 16;
		doc
			.moveTo(startX, y)
			.lineTo(550, y)
			.strokeColor('#cbd5e1')
			.stroke();
		y += 8;

		doc.font('Helvetica').fillColor('#0f172a').fontSize(9);
		for (const c of conceptos) {
			if (y > 700) {
				doc.addPage();
				y = 50;
			}
			const h = Math.max(
				doc.heightOfString(c.descripcion, { width: 240 }),
				12
			);
			doc.text(c.descripcion, colDesc, y, { width: 240 });
			doc.text(String(c.cantidad), colCant, y, { width: 50, align: 'right' });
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
			doc.fillColor('#475569').fontSize(9).text(cotizacion.notas, { width: 500 });
		}

		doc.end();
	});
}

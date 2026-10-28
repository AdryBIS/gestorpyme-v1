import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { datosDespacho, tieneDatosTransferencia } from '#lib/despacho.js';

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
		.replace(/[\u2013\u2014\u2212]/g, '-')
		.replace(/[\u00A0\u202F\u2009]/g, ' ')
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
 * @returns {Promise<Buffer | null>}
 */
async function cargarLogo() {
	const despacho = datosDespacho();
	const candidatos = [
		despacho.logoPath,
		join(process.cwd(), 'static', 'logo-despacho.jpg'),
		join(process.cwd(), 'static', 'logo-despacho.jpeg'),
		join(process.cwd(), 'static', 'logo-despacho.png'),
		join(process.cwd(), 'logo-despacho.jpg'),
		join(process.cwd(), 'logo-despacho.png')
	].filter(Boolean);

	for (const p of candidatos) {
		try {
			if (existsSync(p)) return readFileSync(p);
		} catch {
			/* ignore */
		}
	}

	if (despacho.logoUrl) {
		try {
			const res = await fetch(despacho.logoUrl);
			if (res.ok) return Buffer.from(await res.arrayBuffer());
		} catch (err) {
			console.warn('[pdf] No se pudo descargar logo:', err?.message ?? err);
		}
	}

	return null;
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
 *     fechaInicioEstimada?: Date | string | null,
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
export async function generarPdfCotizacion({ cotizacion, cliente, conceptos }) {
	const despacho = datosDespacho();
	const logo = await cargarLogo();

	return new Promise((resolve, reject) => {
		try {
			const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
			/** @type {Buffer[]} */
			const chunks = [];
			doc.on('data', (c) => chunks.push(c));
			doc.on('end', () => resolve(Buffer.concat(chunks)));
			doc.on('error', reject);

			const headerTop = 50;
			if (logo) {
				try {
					doc.image(logo, 50, headerTop, { fit: [90, 90] });
					doc.fillColor('#0f172a').fontSize(18).text(safe(despacho.nombre), 152, headerTop + 12, {
						width: 380
					});
					doc.fillColor('#64748b').fontSize(10);
					let infoY = headerTop + 38;
					if (despacho.rfc) {
						doc.text(safe(`RFC: ${despacho.rfc}`), 152, infoY);
						infoY += 14;
					}
					if (despacho.contactoEmail) {
						doc.text(safe(despacho.contactoEmail), 152, infoY);
					}
					doc.y = Math.max(doc.y, headerTop + 100);
				} catch (err) {
					console.warn('[pdf] Logo inválido, se usa marca de texto:', err?.message ?? err);
					dibujarMarcaTexto(doc, despacho);
				}
			} else {
				dibujarMarcaTexto(doc, despacho);
			}

			doc.moveDown(0.8);
			doc.fillColor('#0f172a').fontSize(16).text(safe(`Cotizacion ${cotizacion.numero}`));
			doc.fillColor('#64748b').fontSize(10);
			doc.text(safe(`Estado: ${cotizacion.estado}`));
			doc.text(safe(`Fecha: ${fechaCorta(cotizacion.fecha)}`));
			if (cotizacion.vencimiento) {
				doc.text(safe(`Vigencia: ${fechaCorta(cotizacion.vencimiento)}`));
			}
			if (cotizacion.fechaInicioEstimada) {
				doc.text(safe(`Inicio estimado: ${fechaCorta(cotizacion.fechaInicioEstimada)}`));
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
			doc.fillColor('#0a0a0a').fontSize(12).font('Helvetica-Bold');
			doc.text(`Total: ${money(cotizacion.total)}`, { align: 'right' });
			doc.font('Helvetica');

			if (cotizacion.notas) {
				doc.moveDown();
				doc.fillColor('#0f172a').fontSize(11).text('Notas');
				doc.fillColor('#475569').fontSize(9).text(safe(cotizacion.notas), { width: 500 });
			}

			if (tieneDatosTransferencia(despacho)) {
				if (doc.y > 680) doc.addPage();
				doc.moveDown(1.2);
				doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold').text('Datos para transferencia');
				doc.font('Helvetica').fillColor('#334155').fontSize(10);
				doc.moveDown(0.3);
				if (despacho.beneficiario) {
					doc.text(safe(`Beneficiario: ${despacho.beneficiario}`));
				}
				if (despacho.banco) {
					doc.text(safe(`Banco: ${despacho.banco}`));
				}
				if (despacho.clabe) {
					doc.text(safe(`CLABE: ${despacho.clabe}`));
				}
			}

			doc.end();
		} catch (err) {
			reject(err);
		}
	});
}

/**
 * @param {import('pdfkit')} doc
 * @param {ReturnType<typeof datosDespacho>} despacho
 */
function dibujarMarcaTexto(doc, despacho) {
	doc.roundedRect(50, 50, 48, 48, 8).fill('#e11d2e');
	doc.fillColor('#ffffff').fontSize(16).font('Helvetica-Bold');
	const iniciales = safe(despacho.nombre)
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase() ?? '')
		.join('');
	doc.text(iniciales || 'GP', 50, 66, { width: 48, align: 'center' });
	doc.font('Helvetica');
	doc.fillColor('#0a0a0a').fontSize(18).text(safe(despacho.nombre), 110, 58, { width: 400 });
	doc.fillColor('#64748b').fontSize(10);
	let infoY = 82;
	if (despacho.rfc) {
		doc.text(safe(`RFC: ${despacho.rfc}`), 110, infoY);
		infoY += 14;
	}
	if (despacho.contactoEmail) {
		doc.text(safe(despacho.contactoEmail), 110, infoY);
	}
	doc.y = 110;
}

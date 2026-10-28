import { datosDespacho } from '#lib/despacho.js';
import { logoSrcParaEmail } from '#lib/emailLogo.js';

/** @param {number} n */
function formatMXN(n) {
	return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
}

/** @param {string | null | undefined} value */
function esc(value) {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

/** Paleta Norte Macha (inline para clientes de correo) */
const BRAND = {
	black: '#0a0a0a',
	charcoal: '#141414',
	ink: '#1c1c1c',
	red: '#e11d2e',
	redDark: '#b41220',
	redSoft: '#fde8ea',
	cyan: '#22d3ee',
	cyanDark: '#0e7490',
	cream: '#f6f3ef',
	stone: '#e7e2db',
	muted: '#8a847c',
	white: '#ffffff'
};

/**
 * Shell HTML con branding Norte Macha.
 * @param {{
 *   title: string,
 *   accent?: 'red' | 'cyan',
 *   bodyHtml: string,
 *   footerNote?: string
 * }} opts
 */
function layoutMarca({ title, accent = 'red', bodyHtml, footerNote }) {
	const despacho = datosDespacho();
	const logoSrc = logoSrcParaEmail();
	const accentColor = accent === 'cyan' ? BRAND.cyanDark : BRAND.red;
	const nombre = esc(despacho.nombre);
	const contacto = despacho.contactoEmail ? esc(despacho.contactoEmail) : '';

	const logoBlock = logoSrc
		? `<img src="${esc(logoSrc)}" alt="${nombre}" width="56" height="56" style="display:block;width:56px;height:56px;border-radius:8px;object-fit:cover;border:1px solid rgba(225,29,46,0.55);" />`
		: `<div style="width:56px;height:56px;border-radius:8px;background:${BRAND.red};color:${BRAND.white};font-family:Arial,sans-serif;font-size:18px;font-weight:bold;line-height:56px;text-align:center;">NM</div>`;

	return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.cream};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${BRAND.white};border-radius:10px;overflow:hidden;border:1px solid ${BRAND.stone};">
          <!-- Header marca -->
          <tr>
            <td style="background:${BRAND.black};padding:20px 28px;border-bottom:3px solid ${BRAND.red};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="64" valign="middle" style="padding-right:14px;">
                    ${logoBlock}
                  </td>
                  <td valign="middle">
                    <p style="margin:0;color:${BRAND.white};font-size:18px;font-weight:bold;letter-spacing:0.04em;text-transform:uppercase;">${nombre}</p>
                    <p style="margin:4px 0 0;color:${BRAND.cyan};font-size:12px;">Salsa Macha · Gestión</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Barra de título -->
          <tr>
            <td style="background:${accentColor};padding:16px 28px;">
              <h1 style="margin:0;color:${BRAND.white};font-size:20px;font-weight:bold;line-height:1.3;">${esc(title)}</h1>
            </td>
          </tr>
          <!-- Cuerpo -->
          <tr>
            <td style="padding:28px;color:${BRAND.ink};font-size:15px;line-height:1.55;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:${BRAND.black};padding:20px 28px;text-align:center;">
              ${
								footerNote
									? `<p style="margin:0 0 8px;color:${BRAND.stone};font-size:12px;line-height:1.4;">${esc(footerNote)}</p>`
									: ''
							}
              ${
								contacto
									? `<p style="margin:0 0 8px;font-size:12px;"><a href="mailto:${contacto}" style="color:${BRAND.cyan};text-decoration:none;">${contacto}</a></p>`
									: ''
							}
              <p style="margin:0;color:${BRAND.muted};font-size:11px;">Artesanal · Chihuahua · ${nombre}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * @param {{
 *   cliente: { nombre: string },
 *   cotizacion: {
 *     numero: string,
 *     subtotal: number,
 *     iva: number,
 *     total: number,
 *     vencimiento?: string | Date | null,
 *     notas?: string | null
 *   },
 *   conceptos: Array<{
 *     descripcion: string,
 *     cantidad: number,
 *     precioUnitario: number,
 *     subtotal: number
 *   }>,
 *   contactoEmail?: string | null,
 *   verUrl?: string | null
 * }} args
 */
export function templateCotizacionEnviada({
	cliente,
	cotizacion,
	conceptos,
	contactoEmail,
	verUrl
}) {
	const filasConceptos = conceptos
		.map(
			(c) => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid ${BRAND.stone};color:${BRAND.ink};">${esc(c.descripcion)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid ${BRAND.stone};text-align:center;color:${BRAND.ink};">${esc(c.cantidad)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid ${BRAND.stone};text-align:right;color:${BRAND.ink};">${formatMXN(c.precioUnitario)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid ${BRAND.stone};text-align:right;color:${BRAND.ink};">${formatMXN(c.subtotal)}</td>
    </tr>`
		)
		.join('');

	const vencimientoHtml = cotizacion.vencimiento
		? `<p style="color:${BRAND.muted};font-size:13px;margin:16px 0 0;">Esta cotización tiene vigencia hasta el <strong style="color:${BRAND.ink};">${esc(
				new Date(cotizacion.vencimiento).toLocaleDateString('es-MX')
			)}</strong>.</p>`
		: '';

	const notasHtml = cotizacion.notas
		? `<div style="background:${BRAND.redSoft};border-left:3px solid ${BRAND.red};padding:12px 16px;margin-top:16px;border-radius:0 6px 6px 0;"><p style="margin:0;font-size:13px;color:${BRAND.ink};">${esc(
				cotizacion.notas
			)}</p></div>`
		: '';

	const bodyHtml = `
      <p style="margin:0 0 12px;color:${BRAND.ink};">Estimado/a <strong>${esc(cliente.nombre)}</strong>,</p>
      <p style="margin:0 0 20px;color:${BRAND.ink};">Le enviamos la cotización <strong>${esc(cotizacion.numero)}</strong> con el siguiente desglose:</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:14px;">
        <thead>
          <tr style="background:${BRAND.cream};">
            <th style="padding:10px 12px;text-align:left;color:${BRAND.muted};font-size:12px;text-transform:uppercase;letter-spacing:0.03em;">Descripción</th>
            <th style="padding:10px 12px;text-align:center;color:${BRAND.muted};font-size:12px;text-transform:uppercase;">Cant.</th>
            <th style="padding:10px 12px;text-align:right;color:${BRAND.muted};font-size:12px;text-transform:uppercase;">P. unit.</th>
            <th style="padding:10px 12px;text-align:right;color:${BRAND.muted};font-size:12px;text-transform:uppercase;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${filasConceptos}</tbody>
      </table>
      <div style="text-align:right;margin-top:8px;padding:16px;background:${BRAND.cream};border:1px solid ${BRAND.stone};border-radius:8px;">
        <p style="margin:4px 0;color:${BRAND.muted};font-size:13px;">Subtotal: ${formatMXN(cotizacion.subtotal)}</p>
        <p style="margin:4px 0;color:${BRAND.muted};font-size:13px;">IVA (16%): ${formatMXN(cotizacion.iva)}</p>
        <p style="margin:8px 0 0;color:${BRAND.red};font-size:22px;font-weight:bold;">Total: ${formatMXN(cotizacion.total)}</p>
      </div>
      ${vencimientoHtml}
      ${notasHtml}
      <div style="text-align:center;margin-top:28px;">
        ${
					verUrl
						? `<a href="${esc(verUrl)}" style="display:inline-block;background:${BRAND.red};color:${BRAND.white};text-decoration:none;padding:12px 22px;border-radius:6px;font-size:14px;font-weight:bold;margin:4px;">Ver cotización</a>`
						: ''
				}
        ${
					contactoEmail
						? `<a href="mailto:${esc(contactoEmail)}?subject=${esc(
								`Respuesta a cotización ${cotizacion.numero}`
							)}" style="display:inline-block;background:${BRAND.white};color:${BRAND.red};border:1px solid ${BRAND.red};text-decoration:none;padding:12px 22px;border-radius:6px;font-size:14px;font-weight:bold;margin:4px;">Contactar</a>`
						: ''
				}
      </div>`;

	return layoutMarca({
		title: `Cotización ${cotizacion.numero}`,
		accent: 'red',
		bodyHtml,
		footerNote: 'Puede ver el detalle en línea o responder a este correo.'
	});
}

/**
 * @param {{
 *   cliente: { nombre: string },
 *   cotizacion: {
 *     numero: string,
 *     total: number,
 *     vencimiento?: string | Date | null,
 *     fechaInicioEstimada?: string | Date | null
 *   },
 *   contactoEmail?: string | null
 * }} args
 */
export function templateCotizacionAprobada({ cliente, cotizacion, contactoEmail }) {
	const inicioHtml = cotizacion.fechaInicioEstimada
		? `<p style="color:${BRAND.ink};font-size:15px;margin:0 0 12px;">Fecha estimada de inicio: <strong>${esc(
				new Date(cotizacion.fechaInicioEstimada).toLocaleDateString('es-MX')
			)}</strong>.</p>`
		: cotizacion.vencimiento
			? `<p style="color:${BRAND.muted};font-size:13px;margin:0 0 12px;">Vigencia de la cotización: <strong style="color:${BRAND.ink};">${esc(
					new Date(cotizacion.vencimiento).toLocaleDateString('es-MX')
				)}</strong>.</p>`
			: '';

	const bodyHtml = `
      <p style="margin:0 0 12px;color:${BRAND.ink};">Estimado/a <strong>${esc(cliente.nombre)}</strong>,</p>
      <p style="margin:0 0 20px;color:${BRAND.ink};">Con gusto le confirmamos que la cotización <strong>${esc(
				cotizacion.numero
			)}</strong> ha sido aprobada. Su proyecto ya está en marcha con nuestro equipo.</p>
      <div style="text-align:center;padding:22px;background:#ecfeff;border:1px solid ${BRAND.cyan};border-radius:8px;margin:0 0 20px;">
        <p style="margin:0;color:${BRAND.cyanDark};font-size:13px;text-transform:uppercase;letter-spacing:0.04em;">Monto aprobado</p>
        <p style="margin:10px 0 0;color:${BRAND.cyanDark};font-size:28px;font-weight:bold;">${formatMXN(
					cotizacion.total
				)}</p>
      </div>
      ${inicioHtml}
      <p style="margin:0;color:${BRAND.ink};font-size:14px;">Cualquier duda o ajuste, estamos a sus órdenes.</p>
      ${
				contactoEmail
					? `<div style="text-align:center;margin-top:24px;">
        <a href="mailto:${esc(contactoEmail)}?subject=${esc(
							`Seguimiento cotización ${cotizacion.numero}`
						)}" style="display:inline-block;background:${BRAND.cyanDark};color:${BRAND.white};text-decoration:none;padding:12px 22px;border-radius:6px;font-size:14px;font-weight:bold;">Contactar</a>
      </div>`
					: ''
			}`;

	return layoutMarca({
		title: '¡Cotización aprobada!',
		accent: 'cyan',
		bodyHtml,
		footerNote: 'Gracias por confiar en nosotros.'
	});
}

/**
 * @param {{
 *   cliente: { nombre: string },
 *   cotizacion: { numero: string, fecha?: string | Date | null },
 *   saldoPendiente: number,
 *   transferencia?: {
 *     banco?: string,
 *     clabe?: string,
 *     beneficiario?: string
 *   } | null
 * }} args
 */
export function templateRecordatorioPago({ cliente, cotizacion, saldoPendiente, transferencia }) {
	const fechaHtml = cotizacion.fecha
		? `<p style="color:${BRAND.muted};font-size:13px;margin:0 0 12px;">Fecha de cotización: <strong style="color:${BRAND.ink};">${esc(
				new Date(cotizacion.fecha).toLocaleDateString('es-MX')
			)}</strong></p>`
		: '';

	const tieneTransfer =
		transferencia && (transferencia.banco || transferencia.clabe || transferencia.beneficiario);

	const transferHtml = tieneTransfer
		? `<div style="background:${BRAND.cream};border:1px solid ${BRAND.stone};border-left:3px solid ${BRAND.red};border-radius:0 8px 8px 0;padding:16px;margin-top:20px;">
        <p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:${BRAND.ink};">Datos para transferencia</p>
        ${transferencia.beneficiario ? `<p style="margin:4px 0;font-size:13px;color:${BRAND.ink};">Beneficiario: <strong>${esc(transferencia.beneficiario)}</strong></p>` : ''}
        ${transferencia.banco ? `<p style="margin:4px 0;font-size:13px;color:${BRAND.ink};">Banco: <strong>${esc(transferencia.banco)}</strong></p>` : ''}
        ${transferencia.clabe ? `<p style="margin:4px 0;font-size:13px;color:${BRAND.ink};">CLABE: <strong>${esc(transferencia.clabe)}</strong></p>` : ''}
      </div>`
		: '';

	const bodyHtml = `
      <p style="margin:0 0 12px;color:${BRAND.ink};">Estimado/a <strong>${esc(cliente.nombre)}</strong>,</p>
      <p style="margin:0 0 16px;color:${BRAND.ink};">Le recordamos que tiene un saldo pendiente correspondiente a la cotización <strong>${esc(cotizacion.numero)}</strong>.</p>
      ${fechaHtml}
      <div style="text-align:center;padding:24px;background:${BRAND.redSoft};border:1px solid ${BRAND.red};border-radius:8px;margin:8px 0 0;">
        <p style="margin:0;color:${BRAND.redDark};font-size:13px;text-transform:uppercase;letter-spacing:0.04em;">Saldo pendiente</p>
        <p style="margin:10px 0 0;color:${BRAND.red};font-size:28px;font-weight:bold;">${formatMXN(saldoPendiente)}</p>
      </div>
      ${transferHtml}
      <p style="color:${BRAND.ink};font-size:14px;margin:20px 0 0;">Para cualquier aclaración, no dude en contactarnos. Agradecemos su preferencia.</p>`;

	return layoutMarca({
		title: 'Recordatorio de pago',
		accent: 'red',
		bodyHtml,
		footerNote: 'Este es un recordatorio automático de cobranza.'
	});
}

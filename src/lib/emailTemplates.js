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
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${esc(c.descripcion)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${esc(c.cantidad)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatMXN(c.precioUnitario)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatMXN(c.subtotal)}</td>
    </tr>`
		)
		.join('');

	const vencimientoHtml = cotizacion.vencimiento
		? `<p style="color:#6b7280;font-size:13px;margin-top:16px;">Esta cotización tiene vigencia hasta el <strong>${esc(
				new Date(cotizacion.vencimiento).toLocaleDateString('es-MX')
			)}</strong>.</p>`
		: '';

	const notasHtml = cotizacion.notas
		? `<div style="background:#f9fafb;border-left:3px solid #e11d2e;padding:12px 16px;margin-top:16px;"><p style="margin:0;font-size:13px;color:#374151;">${esc(
				cotizacion.notas
			)}</p></div>`
		: '';

	return `<!DOCTYPE html>
<html lang="es">
<body style="font-family:Arial,sans-serif;background:#f9fafb;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
    <div style="background:#e11d2e;padding:24px 32px;">
      <h1 style="color:#ffffff;margin:0;font-size:22px;">Cotización ${esc(cotizacion.numero)}</h1>
    </div>
    <div style="padding:32px;">
      <p style="color:#374151;font-size:15px;">Estimado/a <strong>${esc(cliente.nombre)}</strong>,</p>
      <p style="color:#374151;font-size:15px;">Le enviamos la cotización <strong>${esc(cotizacion.numero)}</strong> con el siguiente desglose de servicios:</p>
      <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:10px 12px;text-align:left;color:#6b7280;">Descripción</th>
            <th style="padding:10px 12px;text-align:center;color:#6b7280;">Cant.</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;">Precio Unit.</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${filasConceptos}</tbody>
      </table>
      <div style="text-align:right;margin-top:16px;padding:16px;background:#eef2ff;border-radius:6px;">
        <p style="margin:4px 0;color:#6b7280;font-size:13px;">Subtotal: ${formatMXN(cotizacion.subtotal)}</p>
        <p style="margin:4px 0;color:#6b7280;font-size:13px;">IVA (16%): ${formatMXN(cotizacion.iva)}</p>
        <p style="margin:0;color:#e11d2e;font-size:20px;font-weight:bold;">Total: ${formatMXN(cotizacion.total)}</p>
      </div>
      ${vencimientoHtml}
      ${notasHtml}
      <div style="text-align:center;margin-top:28px;">
        ${
					verUrl
						? `<a href="${esc(verUrl)}" style="display:inline-block;background:#e11d2e;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;font-weight:bold;margin:4px;">
          Ver cotización
        </a>`
						: ''
				}
        ${
					contactoEmail
						? `<a href="mailto:${esc(contactoEmail)}?subject=${esc(
								`Respuesta a cotización ${cotizacion.numero}`
							)}" style="display:inline-block;background:#ffffff;color:#e11d2e;border:1px solid #e11d2e;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;font-weight:bold;margin:4px;">
          Contactar al despacho
        </a>`
						: ''
				}
      </div>
    </div>
    <div style="background:#f3f4f6;padding:20px 32px;font-size:12px;color:#9ca3af;text-align:center;">
      <p style="margin:0;">Puede ver el detalle en línea o responder a este correo.</p>
    </div>
  </div>
</body>
</html>`;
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
		? `<p style="color:#374151;font-size:15px;">Fecha estimada de inicio: <strong>${esc(
				new Date(cotizacion.fechaInicioEstimada).toLocaleDateString('es-MX')
			)}</strong>.</p>`
		: cotizacion.vencimiento
			? `<p style="color:#6b7280;font-size:13px;">Vigencia de la cotización: <strong>${esc(
					new Date(cotizacion.vencimiento).toLocaleDateString('es-MX')
				)}</strong>.</p>`
			: '';

	return `<!DOCTYPE html>
<html lang="es">
<body style="font-family:Arial,sans-serif;background:#f9fafb;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
    <div style="background:#0e7490;padding:24px 32px;">
      <h1 style="color:#ffffff;margin:0;font-size:22px;">¡Cotización aprobada!</h1>
    </div>
    <div style="padding:32px;">
      <p style="color:#374151;font-size:15px;">Estimado/a <strong>${esc(cliente.nombre)}</strong>,</p>
      <p style="color:#374151;font-size:15px;">Con gusto le confirmamos que la cotización <strong>${esc(
				cotizacion.numero
			)}</strong> ha sido aprobada. Su proyecto ya está en marcha con nuestro equipo.</p>
      <div style="text-align:center;padding:20px;background:#ecfdf5;border-radius:8px;margin:20px 0;">
        <p style="margin:0;color:#065f46;font-size:13px;">Monto aprobado</p>
        <p style="margin:8px 0 0;color:#0e7490;font-size:26px;font-weight:bold;">${formatMXN(
					cotizacion.total
				)}</p>
      </div>
      ${inicioHtml}
      <p style="color:#374151;font-size:14px;">Cualquier duda o ajuste, estamos a sus órdenes.</p>
      ${
				contactoEmail
					? `<div style="text-align:center;margin-top:24px;">
        <a href="mailto:${esc(contactoEmail)}?subject=${esc(
							`Seguimiento cotización ${cotizacion.numero}`
						)}" style="display:inline-block;background:#0e7490;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;font-weight:bold;">
          Contactar al despacho
        </a>
      </div>`
					: ''
			}
    </div>
    <div style="background:#f3f4f6;padding:20px 32px;font-size:12px;color:#9ca3af;text-align:center;">
      <p style="margin:0;">Gracias por confiar en nosotros.</p>
    </div>
  </div>
</body>
</html>`;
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
		? `<p style="color:#6b7280;font-size:13px;margin:0 0 8px;">Fecha de cotización: <strong>${esc(
				new Date(cotizacion.fecha).toLocaleDateString('es-MX')
			)}</strong></p>`
		: '';

	const tieneTransfer =
		transferencia && (transferencia.banco || transferencia.clabe || transferencia.beneficiario);

	const transferHtml = tieneTransfer
		? `<div style="background:#f3f4f6;border-radius:8px;padding:16px;margin-top:20px;">
        <p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:#374151;">Datos para transferencia</p>
        ${transferencia.beneficiario ? `<p style="margin:4px 0;font-size:13px;color:#4b5563;">Beneficiario: <strong>${esc(transferencia.beneficiario)}</strong></p>` : ''}
        ${transferencia.banco ? `<p style="margin:4px 0;font-size:13px;color:#4b5563;">Banco: <strong>${esc(transferencia.banco)}</strong></p>` : ''}
        ${transferencia.clabe ? `<p style="margin:4px 0;font-size:13px;color:#4b5563;">CLABE: <strong>${esc(transferencia.clabe)}</strong></p>` : ''}
      </div>`
		: '';

	return `<!DOCTYPE html>
<html lang="es">
<body style="font-family:Arial,sans-serif;background:#f9fafb;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;">
    <div style="background:#1F2937;padding:24px 32px;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;">Recordatorio de pago</h1>
    </div>
    <div style="padding:32px;">
      <p style="color:#374151;">Estimado/a <strong>${esc(cliente.nombre)}</strong>,</p>
      <p style="color:#374151;">Le recordamos que tiene un saldo pendiente correspondiente a la cotización <strong>${esc(cotizacion.numero)}</strong>.</p>
      ${fechaHtml}
      <div style="text-align:center;padding:24px;background:#fef3c7;border-radius:8px;margin:20px 0;">
        <p style="margin:0;color:#92400e;font-size:13px;">Saldo pendiente</p>
        <p style="margin:8px 0 0;color:#92400e;font-size:28px;font-weight:bold;">${formatMXN(saldoPendiente)}</p>
      </div>
      ${transferHtml}
      <p style="color:#374151;font-size:14px;margin-top:20px;">Para cualquier aclaración, no dude en contactarnos. Agradecemos su preferencia.</p>
    </div>
  </div>
</body>
</html>`;
}

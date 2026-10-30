<script>
	import { goto } from '$app/navigation';

	let { data } = $props();

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	/** @param {Event & { currentTarget: HTMLInputElement }} e */
	function cambiarMes(e) {
		const mes = e.currentTarget.value;
		goto(`/reportes/mes?mes=${mes}`);
	}

	/** @param {string} v */
	function escHtml(v) {
		return String(v ?? '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function exportarExcel() {
		const marca = data.despacho?.nombre || 'Norte Macha';
		const rfc = data.despacho?.rfc || '';
		const correo = data.despacho?.contactoEmail || '';
		const generado = new Date().toLocaleString('es-MX');

		const filasHtml = data.filas
			.map(
				(f) => `
      <tr>
        <td>${escHtml(f.clienteNombre)}</td>
        <td>${escHtml(f.clienteEmpresa ?? '')}</td>
        <td style="text-align:right;">${f.numCotizaciones}</td>
        <td style="text-align:right;">${f.montoTotal.toFixed(2)}</td>
        <td style="text-align:right;">${f.montoCobrado.toFixed(2)}</td>
        <td style="text-align:right;">${f.porcentaje.toFixed(1)}%</td>
      </tr>`
			)
			.join('');

		const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
  <x:Name>Reporte</x:Name>
  <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
  </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #1c1c1c; }
    .brand { background: #0a0a0a; color: #ffffff; padding: 16px 20px; }
    .brand h1 { margin: 0; font-size: 20px; letter-spacing: 0.04em; text-transform: uppercase; }
    .brand p { margin: 4px 0 0; color: #22d3ee; font-size: 12px; }
    .accent { height: 4px; background: #e11d2e; }
    .meta { padding: 14px 20px; background: #f6f3ef; border-bottom: 1px solid #e7e2db; }
    .meta p { margin: 2px 0; font-size: 12px; color: #8a847c; }
    .meta strong { color: #1c1c1c; }
    table.data { border-collapse: collapse; width: 100%; margin-top: 12px; }
    table.data th {
      background: #e11d2e; color: #ffffff; font-size: 11px; text-transform: uppercase;
      letter-spacing: 0.03em; padding: 10px 12px; text-align: left;
    }
    table.data td { border-bottom: 1px solid #e7e2db; padding: 9px 12px; font-size: 12px; }
    table.data tr:nth-child(even) td { background: #f6f3ef; }
    .totales { margin-top: 16px; padding: 12px 20px; background: #fde8ea; border-left: 4px solid #e11d2e; }
    .totales p { margin: 4px 0; font-size: 12px; }
    .footer { margin-top: 18px; padding: 10px 20px; font-size: 10px; color: #8a847c; }
  </style>
</head>
<body>
  <div class="brand">
    <h1>${escHtml(marca)}</h1>
    <p>Salsa Macha · Gestión · Reporte mensual</p>
  </div>
  <div class="accent"></div>
  <div class="meta">
    <p><strong>Periodo:</strong> ${escHtml(data.mesLabel)}</p>
    ${rfc ? `<p><strong>RFC:</strong> ${escHtml(rfc)}</p>` : ''}
    ${correo ? `<p><strong>Contacto:</strong> ${escHtml(correo)}</p>` : ''}
    <p><strong>Generado:</strong> ${escHtml(generado)}</p>
  </div>
  <table class="data">
    <thead>
      <tr>
        <th>Cliente</th>
        <th>Empresa</th>
        <th style="text-align:right;"># Cotizaciones</th>
        <th style="text-align:right;">Monto total</th>
        <th style="text-align:right;">Monto cobrado</th>
        <th style="text-align:right;">% del mes</th>
      </tr>
    </thead>
    <tbody>
      ${filasHtml || '<tr><td colspan="6">Sin datos</td></tr>'}
    </tbody>
  </table>
  <div class="totales">
    <p><strong>Cotizaciones:</strong> ${data.numCotizaciones}</p>
    <p><strong>Monto total:</strong> ${data.totalMes.toFixed(2)} MXN</p>
    <p><strong>Cobrado en el mes:</strong> ${data.totalCobrado.toFixed(2)} MXN</p>
  </div>
  <div class="footer">Artesanal · Chihuahua · ${escHtml(marca)}</div>
</body>
</html>`;

		const blob = new Blob(['\uFEFF' + html], {
			type: 'application/vnd.ms-excel;charset=utf-8;'
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `reporte-${data.mes}-${marca.replace(/\s+/g, '-').toLowerCase()}.xls`;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
	<div>
		<h1 class="text-2xl font-semibold text-brand-ink">Reporte del mes</h1>
		<p class="mt-1 text-sm text-slate-600 capitalize">
			Resumen por cliente · {data.mesLabel}
		</p>
	</div>
	<div class="flex flex-wrap items-end gap-3">
		<label class="block text-sm">
			<span class="mb-1 block text-xs font-medium text-slate-500">Mes</span>
			<input
				type="month"
				value={data.mes}
				onchange={cambiarMes}
				class="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
			/>
		</label>
		<button
			type="button"
			onclick={exportarExcel}
			class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
			disabled={data.filas.length === 0}
		>
			Exportar Excel
		</button>
	</div>
</div>

<div class="mb-6 grid gap-4 sm:grid-cols-3">
	<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Cotizaciones</p>
		<p class="mt-1 text-2xl font-semibold text-brand-ink">{data.numCotizaciones}</p>
	</div>
	<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Monto total</p>
		<p class="mt-1 text-2xl font-semibold text-brand-ink">{money(data.totalMes)}</p>
	</div>
	<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Cobrado en el mes</p>
		<p class="mt-1 text-2xl font-semibold text-emerald-700">{money(data.totalCobrado)}</p>
	</div>
</div>

<div class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
	<div class="overflow-x-auto">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Cliente</th>
					<th class="px-4 py-3 text-right"># Cotizaciones</th>
					<th class="px-4 py-3 text-right">Monto total</th>
					<th class="px-4 py-3 text-right">Monto cobrado</th>
					<th class="px-4 py-3 text-right">% del mes</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.filas as fila (fila.clienteId)}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-3">
							<a
								href="/clientes/{fila.clienteId}"
								class="font-medium text-slate-900 hover:underline"
							>
								{fila.clienteNombre}
							</a>
							{#if fila.clienteEmpresa}
								<p class="text-xs text-slate-500">{fila.clienteEmpresa}</p>
							{/if}
						</td>
						<td class="px-4 py-3 text-right">{fila.numCotizaciones}</td>
						<td class="px-4 py-3 text-right font-medium">{money(fila.montoTotal)}</td>
						<td class="px-4 py-3 text-right text-emerald-700">{money(fila.montoCobrado)}</td>
						<td class="px-4 py-3 text-right">{fila.porcentaje.toFixed(1)}%</td>
					</tr>
				{:else}
					<tr>
						<td colspan="5" class="px-4 py-8 text-center text-slate-500">
							No hay cotizaciones (no borrador) en este mes.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

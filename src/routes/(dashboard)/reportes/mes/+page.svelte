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

	function exportarCsv() {
		const headers = [
			'Cliente',
			'Empresa',
			'# Cotizaciones',
			'Monto total',
			'Monto cobrado',
			'% del mes'
		];
		const rows = data.filas.map((f) => [
			f.clienteNombre,
			f.clienteEmpresa ?? '',
			String(f.numCotizaciones),
			f.montoTotal.toFixed(2),
			f.montoCobrado.toFixed(2),
			f.porcentaje.toFixed(1)
		]);

		const escape = (/** @type {string} */ v) => `"${String(v).replace(/"/g, '""')}"`;
		const csv = [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
		const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `reporte-${data.mes}.csv`;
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
			onclick={exportarCsv}
			class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
			disabled={data.filas.length === 0}
		>
			Exportar CSV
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

<script>
	import { enhance } from '$app/forms';

	let { data, form } = $props();

	let flash = $state('');

	$effect(() => {
		if (form?.success && form.flash) {
			flash = form.flash;
			const t = setTimeout(() => (flash = ''), 4000);
			return () => clearTimeout(t);
		}
	});

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	/** @param {string} iso */
	function formatFecha(iso) {
		return new Date(iso).toLocaleDateString('es-MX', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	/** @param {number} dias */
	function filaClass(dias) {
		if (dias > 30) return 'bg-red-50';
		if (dias > 15) return 'bg-yellow-50';
		return '';
	}
</script>

<div class="mb-6">
	<h1 class="text-2xl font-semibold text-slate-900">Cobranza</h1>
	<p class="mt-1 text-sm text-slate-600">Cartera pendiente de cotizaciones aprobadas y facturadas.</p>
	<p class="mt-3 text-lg font-semibold text-slate-900">
		Cartera pendiente total: {money(data.carteraPendiente)} MXN
	</p>
</div>

{#if flash}
	<div
		class="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
	>
		{flash}
	</div>
{/if}

{#if form?.error}
	<div class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{form.error}</div>
{/if}

<div class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
	<div class="overflow-x-auto">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Cliente</th>
					<th class="px-4 py-3">Número</th>
					<th class="px-4 py-3">Fecha</th>
					<th class="px-4 py-3 text-right">Total</th>
					<th class="px-4 py-3 text-right">Pagado</th>
					<th class="px-4 py-3 text-right">Pendiente</th>
					<th class="px-4 py-3 text-right">Días</th>
					<th class="px-4 py-3 text-right">Acción</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.filas as fila (fila.id)}
					<tr class="{filaClass(fila.diasTranscurridos)} hover:brightness-95">
						<td class="px-4 py-3">
							<p class="font-medium text-slate-900">{fila.clienteNombre}</p>
							{#if fila.clienteEmpresa}
								<p class="text-xs text-slate-500">{fila.clienteEmpresa}</p>
							{/if}
						</td>
						<td class="px-4 py-3">
							<a href="/cotizaciones/{fila.id}" class="font-medium hover:underline">
								{fila.numero}
							</a>
						</td>
						<td class="px-4 py-3 text-slate-600">{formatFecha(fila.fecha)}</td>
						<td class="px-4 py-3 text-right">{money(fila.total)}</td>
						<td class="px-4 py-3 text-right text-emerald-700">{money(fila.pagado)}</td>
						<td class="px-4 py-3 text-right font-semibold text-amber-800">
							{money(fila.saldoPendiente)}
						</td>
						<td class="px-4 py-3 text-right font-medium">{fila.diasTranscurridos}</td>
						<td class="px-4 py-3 text-right">
							<form
								method="POST"
								action="?/enviarRecordatorio"
								use:enhance
							>
								<input type="hidden" name="cotizacionId" value={fila.id} />
								<button
									type="submit"
									class="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
								>
									Enviar recordatorio
								</button>
							</form>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="8" class="px-4 py-8 text-center text-slate-500">
							No hay saldos pendientes en cartera.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

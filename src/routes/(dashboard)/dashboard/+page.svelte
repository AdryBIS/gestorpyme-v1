<script>
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { BADGE_ESTADO } from '#lib/cotizacion/estados.js';

	let { data } = $props();

	/** @type {typeof import('./DashboardCharts.svelte').default | null} */
	let Charts = $state(null);

	onMount(async () => {
		if (!browser) return;
		const mod = await import('./DashboardCharts.svelte');
		Charts = mod.default;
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

	const kpis = $derived([
		{
			label: 'Facturado del mes',
			value: money(data.totalFacturado),
			hint: 'Cotizaciones no borrador',
			icon: '💰',
			tone: 'bg-indigo-50 text-indigo-700'
		},
		{
			label: 'Cobrado del mes',
			value: money(data.totalCobrado),
			hint: 'Pagos registrados',
			icon: '✅',
			tone: 'bg-emerald-50 text-emerald-700'
		},
		{
			label: 'Cartera pendiente',
			value: money(data.carteraPendiente),
			hint: 'Aprobadas y facturadas',
			icon: '⏳',
			tone: 'bg-amber-50 text-amber-800'
		},
		{
			label: 'Cotizaciones activas',
			value: String(data.cotsActivas),
			hint: 'Enviada · Aprobada · Facturada',
			icon: '📋',
			tone: 'bg-sky-50 text-sky-700'
		}
	]);
</script>

<div class="mb-6">
	<h1 class="text-2xl font-semibold text-slate-900">Dashboard</h1>
	<p class="mt-1 text-sm text-slate-600">Resumen de facturación, cobranza y actividad.</p>
</div>

<div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
	{#each kpis as kpi}
		<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
			<div class="flex items-start justify-between gap-3">
				<div>
					<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{kpi.label}</p>
					<p class="mt-2 text-2xl font-semibold text-slate-900">{kpi.value}</p>
					<p class="mt-1 text-xs text-slate-500">{kpi.hint}</p>
				</div>
				<span class="rounded-md px-2 py-1 text-lg {kpi.tone}">{kpi.icon}</span>
			</div>
		</div>
	{/each}
</div>

<div class="mb-6 grid gap-4 lg:grid-cols-2">
	{#if Charts}
		<Charts ingresosPorMes={data.ingresosPorMes} cotsPorEstado={data.cotsPorEstado} />
	{:else}
		<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
			<p class="text-sm text-slate-500">Cargando gráficas…</p>
		</section>
	{/if}
</div>

<div class="grid gap-4 lg:grid-cols-2">
	<section class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
		<div class="border-b border-slate-100 px-5 py-4">
			<h2 class="text-lg font-semibold text-slate-900">Últimas cotizaciones</h2>
		</div>
		<div class="overflow-x-auto">
			<table class="min-w-full divide-y divide-slate-200 text-sm">
				<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
					<tr>
						<th class="px-4 py-3">Número</th>
						<th class="px-4 py-3">Cliente</th>
						<th class="px-4 py-3">Fecha</th>
						<th class="px-4 py-3 text-right">Total</th>
						<th class="px-4 py-3">Estado</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each data.ultimasCots as cot (cot.id)}
						<tr class="hover:bg-slate-50">
							<td class="px-4 py-3">
								<a href="/cotizaciones/{cot.id}" class="font-medium text-indigo-700 hover:underline">
									{cot.numero}
								</a>
							</td>
							<td class="px-4 py-3">
								<p class="font-medium text-slate-900">{cot.clienteNombre}</p>
								{#if cot.clienteEmpresa}
									<p class="text-xs text-slate-500">{cot.clienteEmpresa}</p>
								{/if}
							</td>
							<td class="px-4 py-3 text-slate-600">{formatFecha(cot.fecha)}</td>
							<td class="px-4 py-3 text-right">{money(cot.total)}</td>
							<td class="px-4 py-3">
								<span
									class="rounded-full px-2.5 py-0.5 text-xs font-medium {BADGE_ESTADO[cot.estado] ??
										'bg-slate-100 text-slate-700'}"
								>
									{cot.estado}
								</span>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="5" class="px-4 py-8 text-center text-slate-500">
								Aún no hay cotizaciones.
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
		<div class="border-b border-slate-100 px-5 py-4">
			<h2 class="text-lg font-semibold text-slate-900">Top clientes con saldo pendiente</h2>
		</div>
		<div class="overflow-x-auto">
			<table class="min-w-full divide-y divide-slate-200 text-sm">
				<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
					<tr>
						<th class="px-4 py-3">#</th>
						<th class="px-4 py-3">Cliente</th>
						<th class="px-4 py-3 text-right">Pendiente</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each data.topClientes as cliente, i (cliente.id)}
						<tr class="hover:bg-slate-50">
							<td class="px-4 py-3 text-slate-500">{i + 1}</td>
							<td class="px-4 py-3">
								<a href="/clientes/{cliente.id}" class="font-medium text-slate-900 hover:underline">
									{cliente.nombre}
								</a>
								{#if cliente.empresa}
									<p class="text-xs text-slate-500">{cliente.empresa}</p>
								{/if}
							</td>
							<td class="px-4 py-3 text-right font-semibold text-amber-800">
								{money(cliente.pendiente)}
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="3" class="px-4 py-8 text-center text-slate-500">
								No hay saldos pendientes.
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</div>

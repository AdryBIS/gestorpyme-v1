<script>
	import { BADGE_ESTADO } from '#lib/cotizacion/estados.js';
	import DashboardCharts from './DashboardCharts.svelte';

	let { data } = $props();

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
			label: 'Cobrado del mes',
			value: money(data.totalCobrado),
			hint: 'Pagos registrados',
			icon: '✅',
			tone: 'bg-brand-cyan-soft text-brand-cyan-dark'
		},
		{
			label: 'Pendiente por cobrar',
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
			tone: 'bg-stone-100 text-stone-800'
		},
		{
			label: 'Cotizado del mes',
			value: money(data.totalCotizado),
			hint: 'Saldo pendiente en cotizaciones del mes',
			icon: '💰',
			tone: 'bg-brand-red-soft text-brand-red-dark'
		}
	]);
</script>

<div class="mb-6">
	<h1 class="text-2xl font-semibold text-brand-ink">Dashboard</h1>
	<p class="mt-1 text-sm text-slate-600">Resumen de facturación, cobranza y actividad.</p>
</div>

<div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
	{#each kpis as kpi}
		<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
			<div class="flex items-start justify-between gap-3">
				<div>
					<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">{kpi.label}</p>
					<p class="mt-2 text-2xl font-semibold text-brand-ink">{kpi.value}</p>
					<p class="mt-1 text-xs text-slate-500">{kpi.hint}</p>
				</div>
				<span class="rounded-md px-2 py-1 text-lg {kpi.tone}">{kpi.icon}</span>
			</div>
		</div>
	{/each}
</div>

<div class="mb-6 grid gap-4 lg:grid-cols-2">
	<DashboardCharts ingresosPorMes={data.ingresosPorMes} cotsPorEstado={data.cotsPorEstado} />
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
								<a href="/cotizaciones/{cot.id}" class="font-medium text-brand-red-dark hover:underline">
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

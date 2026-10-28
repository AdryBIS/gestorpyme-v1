<script>
	import { BADGE_ESTADO, ESTADOS } from '#lib/cotizacion/estados.js';

	let { data } = $props();

	let filtroEstado = $state('');
	let filtroCliente = $state('');
	let fechaDesde = $state('');
	let fechaHasta = $state('');

	const filtradas = $derived.by(() => {
		return (data.cotizaciones ?? []).filter((c) => {
			const okEstado = !filtroEstado || c.estado === filtroEstado;
			const okCliente = !filtroCliente || c.clienteId === filtroCliente;

			const dia = c.fecha.slice(0, 10);
			const okDesde = !fechaDesde || dia >= fechaDesde;
			const okHasta = !fechaHasta || dia <= fechaHasta;

			return okEstado && okCliente && okDesde && okHasta;
		});
	});

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	/** @param {string | null} iso */
	function formatFecha(iso) {
		if (!iso) return '—';
		return new Date(iso).toLocaleDateString('es-MX', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Cotizaciones</h1>
		<p class="mt-1 text-sm text-slate-600">Crea y da seguimiento a cotizaciones.</p>
	</div>
	<a
		href="/cotizaciones/nueva"
		class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
	>
		+ Nueva cotización
	</a>
</div>

<div class="mb-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
	<div>
		<label class="mb-1 block text-xs font-medium text-slate-500" for="filtroEstado">Estado</label>
		<select
			id="filtroEstado"
			bind:value={filtroEstado}
			class="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
		>
			<option value="">Todos los estados</option>
			{#each ESTADOS as estado}
				<option value={estado}>{estado}</option>
			{/each}
		</select>
	</div>

	<div>
		<label class="mb-1 block text-xs font-medium text-slate-500" for="filtroCliente">Cliente</label>
		<select
			id="filtroCliente"
			bind:value={filtroCliente}
			class="min-w-[12rem] rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
		>
			<option value="">Todos los clientes</option>
			{#each data.clientes as cli}
				<option value={cli.id}>{cli.nombre}{cli.empresa ? ` — ${cli.empresa}` : ''}</option>
			{/each}
		</select>
	</div>

	<div>
		<label class="mb-1 block text-xs font-medium text-slate-500" for="fechaDesde">Desde</label>
		<input
			id="fechaDesde"
			type="date"
			bind:value={fechaDesde}
			class="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
		/>
	</div>

	<div>
		<label class="mb-1 block text-xs font-medium text-slate-500" for="fechaHasta">Hasta</label>
		<input
			id="fechaHasta"
			type="date"
			bind:value={fechaHasta}
			class="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
		/>
	</div>

	{#if filtroEstado || filtroCliente || fechaDesde || fechaHasta}
		<button
			type="button"
			onclick={() => {
				filtroEstado = '';
				filtroCliente = '';
				fechaDesde = '';
				fechaHasta = '';
			}}
			class="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
		>
			Limpiar filtros
		</button>
	{/if}
</div>

<div class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
	<div class="overflow-x-auto">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Número</th>
					<th class="px-4 py-3">Cliente</th>
					<th class="px-4 py-3">Fecha</th>
					<th class="px-4 py-3">Vencimiento</th>
					<th class="px-4 py-3 text-right">Total</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3 text-right">Acciones</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each filtradas as cot (cot.id)}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-3">
							<a href="/cotizaciones/{cot.id}" class="font-medium text-slate-900 hover:underline">
								{cot.numero}
							</a>
						</td>
						<td class="px-4 py-3 text-slate-700">
							{cot.clienteNombre}
							{#if cot.clienteEmpresa}
								<span class="block text-xs text-slate-500">{cot.clienteEmpresa}</span>
							{/if}
						</td>
						<td class="px-4 py-3 text-slate-600">{formatFecha(cot.fecha)}</td>
						<td class="px-4 py-3 text-slate-600">{formatFecha(cot.vencimiento)}</td>
						<td class="px-4 py-3 text-right font-medium text-slate-900">{money(cot.total)}</td>
						<td class="px-4 py-3">
							<span
								class="rounded-full px-2.5 py-0.5 text-xs font-medium {BADGE_ESTADO[cot.estado] ??
									'bg-slate-100 text-slate-700'}"
							>
								{cot.estado}
							</span>
						</td>
						<td class="px-4 py-3 text-right">
							{#if cot.estado === 'BORRADOR'}
								<a
									href="/cotizaciones/{cot.id}/editar"
									class="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
								>
									Editar
								</a>
							{:else}
								<span class="text-xs text-slate-400">—</span>
							{/if}
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="7" class="px-4 py-8 text-center text-slate-500">
							No hay cotizaciones con esos filtros.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

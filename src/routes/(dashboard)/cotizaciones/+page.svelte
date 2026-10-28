<script>
	import { BADGE_ESTADO, ESTADOS } from '#lib/cotizacion/estados.js';

	let { data } = $props();

	/** @type {string[]} */
	let filtroEstados = $state([]);
	let busquedaCliente = $state('');
	let filtroCliente = $state('');
	let fechaDesde = $state('');
	let fechaHasta = $state('');
	let mostrarClientes = $state(false);
	let mostrarEstados = $state(false);

	const etiquetaEstados = $derived(
		filtroEstados.length === 0
			? 'Todos los estados'
			: filtroEstados.length === 1
				? filtroEstados[0]
				: `${filtroEstados.length} estados`
	);

	const clientesFiltrados = $derived.by(() => {
		const q = busquedaCliente.trim().toLowerCase();
		if (!q) return data.clientes ?? [];
		return (data.clientes ?? []).filter((c) => {
			const nombre = (c.nombre ?? '').toLowerCase();
			const empresa = (c.empresa ?? '').toLowerCase();
			return nombre.includes(q) || empresa.includes(q);
		});
	});

	const clienteSeleccionado = $derived(
		(data.clientes ?? []).find((c) => c.id === filtroCliente) ?? null
	);

	const filtradas = $derived.by(() => {
		return (data.cotizaciones ?? []).filter((c) => {
			const okEstado = filtroEstados.length === 0 || filtroEstados.includes(c.estado);
			const okCliente = !filtroCliente || c.clienteId === filtroCliente;

			const dia = c.fecha.slice(0, 10);
			const okDesde = !fechaDesde || dia >= fechaDesde;
			const okHasta = !fechaHasta || dia <= fechaHasta;

			return okEstado && okCliente && okDesde && okHasta;
		});
	});

	const hayFiltros = $derived(
		filtroEstados.length > 0 || filtroCliente || fechaDesde || fechaHasta
	);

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

	/** @param {string} estado */
	function toggleEstado(estado) {
		if (filtroEstados.includes(estado)) {
			filtroEstados = filtroEstados.filter((e) => e !== estado);
		} else {
			filtroEstados = [...filtroEstados, estado];
		}
	}

	/** @param {{ id: string, nombre: string, empresa?: string | null }} cli */
	function elegirCliente(cli) {
		filtroCliente = cli.id;
		busquedaCliente = cli.empresa ? `${cli.nombre} — ${cli.empresa}` : cli.nombre;
		mostrarClientes = false;
	}

	function limpiarCliente() {
		filtroCliente = '';
		busquedaCliente = '';
		mostrarClientes = false;
	}

	function limpiarFiltros() {
		filtroEstados = [];
		mostrarEstados = false;
		limpiarCliente();
		fechaDesde = '';
		fechaHasta = '';
	}

	function limpiarEstados() {
		filtroEstados = [];
	}
</script>

<svelte:window
	onclick={(e) => {
		const t = /** @type {HTMLElement | null} */ (e.target);
		if (!t?.closest?.('.filtro-estados')) mostrarEstados = false;
		if (!t?.closest?.('.filtro-cliente')) mostrarClientes = false;
	}}
/>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<div>
		<h1 class="text-2xl font-semibold text-brand-ink">Cotizaciones</h1>
		<p class="mt-1 text-sm text-slate-600">Crea y da seguimiento a cotizaciones.</p>
	</div>
	<a
		href="/cotizaciones/nueva"
		class="btn-brand"
	>
		+ Nueva cotización
	</a>
</div>

<div class="mb-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
	<div class="filtro-estados relative min-w-[14rem]">
		<p class="mb-1 text-xs font-medium text-slate-500">Estado</p>
		<button
			type="button"
			class="flex w-full items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-left text-sm outline-none hover:bg-slate-50 focus:border-slate-500"
			aria-expanded={mostrarEstados}
			onclick={(e) => {
				e.stopPropagation();
				mostrarEstados = !mostrarEstados;
				mostrarClientes = false;
			}}
		>
			<span class="truncate {filtroEstados.length ? 'text-slate-900' : 'text-slate-500'}">
				{etiquetaEstados}
			</span>
			<span class="shrink-0 text-slate-400">{mostrarEstados ? '▴' : '▾'}</span>
		</button>
		{#if mostrarEstados}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="absolute z-30 mt-1 w-full min-w-[12rem] rounded-md border border-slate-200 bg-white py-1 shadow-lg"
				onmousedown={(e) => e.preventDefault()}
			>
				{#each ESTADOS as estado}
					<label
						class="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50"
					>
						<input
							type="checkbox"
							class="h-4 w-4 rounded border-slate-300"
							checked={filtroEstados.includes(estado)}
							onchange={() => toggleEstado(estado)}
						/>
						<span
							class="rounded-full px-2 py-0.5 text-xs font-medium {filtroEstados.includes(estado)
								? BADGE_ESTADO[estado]
								: 'bg-slate-100 text-slate-600'}"
						>
							{estado}
						</span>
					</label>
				{/each}
				{#if filtroEstados.length}
					<button
						type="button"
						onclick={limpiarEstados}
						class="w-full border-t border-slate-100 px-3 py-2 text-left text-xs text-slate-500 hover:bg-slate-50"
					>
						Quitar filtro de estado
					</button>
				{/if}
			</div>
		{/if}
	</div>

	<div class="filtro-cliente relative min-w-[14rem]">
		<label class="mb-1 block text-xs font-medium text-slate-500" for="busquedaCliente">Cliente</label>
		<div class="flex gap-1">
			<input
				id="busquedaCliente"
				type="search"
				autocomplete="off"
				placeholder="Buscar cliente…"
				bind:value={busquedaCliente}
				onfocus={() => (mostrarClientes = true)}
				oninput={() => {
					mostrarClientes = true;
					if (clienteSeleccionado) {
						const label = clienteSeleccionado.empresa
							? `${clienteSeleccionado.nombre} — ${clienteSeleccionado.empresa}`
							: clienteSeleccionado.nombre;
						if (busquedaCliente !== label) filtroCliente = '';
					}
				}}
				class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
			/>
			{#if filtroCliente}
				<button
					type="button"
					onclick={limpiarCliente}
					class="rounded-md border border-slate-300 px-2 text-sm text-slate-500 hover:bg-slate-50"
					aria-label="Quitar cliente"
				>
					✕
				</button>
			{/if}
		</div>
		{#if mostrarClientes}
			<ul
				class="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg"
			>
				{#each clientesFiltrados as cli}
					<li>
						<button
							type="button"
							class="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 {filtroCliente ===
							cli.id
								? 'bg-slate-100 font-medium'
								: ''}"
							onclick={() => elegirCliente(cli)}
						>
							{cli.nombre}
							{#if cli.empresa}
								<span class="block text-xs text-slate-500">{cli.empresa}</span>
							{/if}
						</button>
					</li>
				{:else}
					<li class="px-3 py-2 text-sm text-slate-500">Sin coincidencias</li>
				{/each}
			</ul>
		{/if}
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

	{#if hayFiltros}
		<button
			type="button"
			onclick={limpiarFiltros}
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

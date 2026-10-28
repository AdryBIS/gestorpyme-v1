<script>
	/**
	 * @typedef {{ id: string, nombre: string, empresa?: string | null }} ClienteOpt
	 */

	/** @type {{
	 *   clientes: ClienteOpt[],
	 *   value?: string,
	 *   name?: string,
	 *   id?: string,
	 *   required?: boolean,
	 *   error?: string
	 * }} */
	let {
		clientes = [],
		value = $bindable(''),
		name = 'clienteId',
		id = 'clienteId',
		required = false,
		error = ''
	} = $props();

	let busqueda = $state('');
	let abierto = $state(false);
	let tocado = $state(false);

	const seleccionado = $derived(clientes.find((c) => c.id === value) ?? null);

	const filtrados = $derived.by(() => {
		const q = busqueda.trim().toLowerCase();
		if (!q) return clientes;
		return clientes.filter((c) => {
			const nombre = (c.nombre ?? '').toLowerCase();
			const empresa = (c.empresa ?? '').toLowerCase();
			return nombre.includes(q) || empresa.includes(q);
		});
	});

	$effect(() => {
		if (seleccionado && !tocado) {
			busqueda = etiqueta(seleccionado);
		}
	});

	/** @param {ClienteOpt} c */
	function etiqueta(c) {
		return c.empresa ? `${c.nombre} — ${c.empresa}` : c.nombre;
	}

	/** @param {ClienteOpt} c */
	function elegir(c) {
		value = c.id;
		busqueda = etiqueta(c);
		abierto = false;
		tocado = false;
	}

	function limpiar() {
		value = '';
		busqueda = '';
		tocado = true;
		abierto = true;
	}

	function onInput() {
		tocado = true;
		abierto = true;
		if (seleccionado && busqueda !== etiqueta(seleccionado)) {
			value = '';
		}
	}
</script>

<div class="cliente-combobox relative">
	<label class="mb-1 block text-sm font-medium text-slate-700" for={id}>
		Cliente {#if required}<span class="text-red-500">*</span>{/if}
	</label>
	<input type="hidden" {name} {value} {required} />
	<div class="flex gap-1">
		<input
			{id}
			type="search"
			autocomplete="off"
			placeholder="Buscar por nombre o empresa…"
			bind:value={busqueda}
			onfocus={() => (abierto = true)}
			oninput={onInput}
			class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-red"
		/>
		{#if value}
			<button
				type="button"
				onclick={limpiar}
				class="rounded-md border border-slate-300 px-2 text-sm text-slate-500 hover:bg-slate-50"
				aria-label="Quitar cliente"
			>
				✕
			</button>
		{/if}
	</div>

	{#if abierto}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg"
			onmousedown={(e) => e.preventDefault()}
		>
			{#each filtrados.slice(0, 100) as cli (cli.id)}
				<button
					type="button"
					class="block w-full px-3 py-2 text-left text-sm hover:bg-brand-red-soft {value === cli.id
						? 'bg-brand-red-soft font-medium'
						: ''}"
					onclick={() => elegir(cli)}
				>
					{cli.nombre}
					{#if cli.empresa}
						<span class="block text-xs text-slate-500">{cli.empresa}</span>
					{/if}
				</button>
			{:else}
				<p class="px-3 py-2 text-sm text-slate-500">Sin coincidencias</p>
			{/each}
			{#if filtrados.length > 100}
				<p class="border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
					Mostrando 100 de {filtrados.length}. Afina la búsqueda.
				</p>
			{/if}
		</div>
	{/if}

	{#if error}
		<p class="mt-1 text-xs text-red-600">{error}</p>
	{/if}
	{#if required && !value && tocado && busqueda}
		<p class="mt-1 text-xs text-amber-700">Selecciona un cliente de la lista</p>
	{/if}
</div>

<svelte:window
	onclick={(e) => {
		const t = /** @type {HTMLElement | null} */ (e.target);
		if (!t?.closest?.('.cliente-combobox')) abierto = false;
	}}
/>

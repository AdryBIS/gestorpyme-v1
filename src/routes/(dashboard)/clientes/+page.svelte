<script>
	import ClienteFormModal from '#lib/components/ClienteFormModal.svelte';

	let { data, form } = $props();

	const POR_PAGINA = 20;

	let busqueda = $state('');
	let pagina = $state(1);
	let showModal = $state(false);
	let modalMode = $state('crear');
	/** @type {Record<string, string>} */
	let modalValues = $state({});
	let flash = $state('');

	/** Filtrado reactivo por nombre / RFC / empresa */
	const clientesFiltrados = $derived.by(() => {
		const q = busqueda.trim().toLowerCase();
		const lista = data.clientes ?? [];
		if (!q) return lista;
		return lista.filter((c) => {
			const nombre = (c.nombre ?? '').toLowerCase();
			const empresa = (c.empresa ?? '').toLowerCase();
			const rfc = (c.rfc ?? '').toLowerCase();
			return nombre.includes(q) || empresa.includes(q) || rfc.includes(q);
		});
	});

	const totalPaginas = $derived(Math.max(1, Math.ceil(clientesFiltrados.length / POR_PAGINA)));

	const clientesPagina = $derived.by(() => {
		const p = Math.min(pagina, totalPaginas);
		const start = (p - 1) * POR_PAGINA;
		return clientesFiltrados.slice(start, start + POR_PAGINA);
	});

	$effect(() => {
		busqueda;
		pagina = 1;
	});

	$effect(() => {
		if (form?.success && form.flash) {
			flash = form.flash;
			showModal = false;
			const t = setTimeout(() => {
				flash = '';
			}, 4000);
			return () => clearTimeout(t);
		}
		if (form && !form.success && form.errors) {
			showModal = true;
			modalMode = form.action === 'editar' ? 'editar' : 'crear';
			modalValues = form.values ?? modalValues;
		}
	});

	function abrirCrear() {
		modalMode = 'crear';
		modalValues = {};
		showModal = true;
	}

	/** @param {(typeof data.clientes)[number]} cliente */
	function abrirEditar(cliente) {
		if (!cliente.activo) return;
		modalMode = 'editar';
		modalValues = {
			id: cliente.id,
			nombre: cliente.nombre ?? '',
			empresa: cliente.empresa ?? '',
			rfc: cliente.rfc ?? '',
			correo: cliente.correo ?? '',
			telefono: cliente.telefono ?? '',
			direccion: cliente.direccion ?? '',
			notas: cliente.notas ?? ''
		};
		showModal = true;
	}

	/** @param {string} iso */
	function formatFecha(iso) {
		try {
			return new Date(iso).toLocaleDateString('es-MX', {
				year: 'numeric',
				month: 'short',
				day: 'numeric'
			});
		} catch {
			return iso;
		}
	}

	/** @param {{ flash?: string } | undefined} payload */
	function onModalSuccess(payload) {
		if (payload?.flash) flash = payload.flash;
		showModal = false;
		const t = setTimeout(() => {
			flash = '';
		}, 4000);
		return () => clearTimeout(t);
	}
</script>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Clientes</h1>
		<p class="mt-1 text-sm text-slate-600">Administra tu cartera de clientes activos.</p>
	</div>
	<button
		type="button"
		onclick={abrirCrear}
		class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
	>
		+ Nuevo cliente
	</button>
</div>

{#if flash}
	<div
		class="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
	>
		{flash}
	</div>
{/if}

<div class="mb-4">
	<input
		type="search"
		bind:value={busqueda}
		placeholder="Buscar por nombre, RFC o empresa…"
		class="w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
	/>
</div>

<div class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
	<div class="overflow-x-auto">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Nombre</th>
					<th class="px-4 py-3">Empresa</th>
					<th class="px-4 py-3">RFC</th>
					<th class="px-4 py-3">Correo</th>
					<th class="px-4 py-3">Teléfono</th>
					<th class="px-4 py-3">Alta</th>
					<th class="px-4 py-3 text-right">Acciones</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each clientesPagina as cliente (cliente.id)}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-3 font-medium text-slate-900">{cliente.nombre}</td>
						<td class="px-4 py-3 text-slate-600">{cliente.empresa || '—'}</td>
						<td class="px-4 py-3 font-mono text-xs text-slate-600">{cliente.rfc || '—'}</td>
						<td class="px-4 py-3 text-slate-600">{cliente.correo}</td>
						<td class="px-4 py-3 text-slate-600">{cliente.telefono || '—'}</td>
						<td class="px-4 py-3 text-slate-600">{formatFecha(cliente.creadoEn)}</td>
						<td class="px-4 py-3">
							<div class="flex justify-end gap-2">
								<a
									href="/clientes/{cliente.id}"
									class="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
								>
									Ver
								</a>
								<button
									type="button"
									onclick={() => abrirEditar(cliente)}
									class="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
								>
									Editar
								</button>
							</div>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="7" class="px-4 py-8 text-center text-slate-500">
							No hay clientes que coincidan con la búsqueda.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	{#if clientesFiltrados.length > POR_PAGINA}
		<div class="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
			<p class="text-slate-600">
				Página {Math.min(pagina, totalPaginas)} de {totalPaginas} · {clientesFiltrados.length} clientes
			</p>
			<div class="flex gap-2">
				<button
					type="button"
					disabled={pagina <= 1}
					onclick={() => (pagina = Math.max(1, pagina - 1))}
					class="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
				>
					Anterior
				</button>
				<button
					type="button"
					disabled={pagina >= totalPaginas}
					onclick={() => (pagina = Math.min(totalPaginas, pagina + 1))}
					class="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
				>
					Siguiente
				</button>
			</div>
		</div>
	{/if}
</div>

<ClienteFormModal
	open={showModal}
	mode={modalMode}
	values={form && !form.success ? (form.values ?? modalValues) : modalValues}
	errors={form && !form.success ? (form.errors ?? {}) : {}}
	onclose={() => {
		showModal = false;
	}}
	onsuccess={onModalSuccess}
/>

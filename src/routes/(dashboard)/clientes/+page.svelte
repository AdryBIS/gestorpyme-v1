<script>
	import { enhance } from '$app/forms';
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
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
	/** @type {Set<string>} */
	let seleccionados = $state(new Set());
	let eliminandoLote = $state(false);

	const filtro = $derived(data.filtro ?? 'activos');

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

	const idsEliminablesPagina = $derived(
		clientesPagina.filter((c) => c.puedeEliminar !== false).map((c) => c.id)
	);
	const idsEliminablesFiltrados = $derived(
		clientesFiltrados.filter((c) => c.puedeEliminar !== false).map((c) => c.id)
	);
	const todosPaginaSeleccionados = $derived(
		idsEliminablesPagina.length > 0 &&
			idsEliminablesPagina.every((id) => seleccionados.has(id))
	);

	$effect(() => {
		busqueda;
		filtro;
		pagina = 1;
		seleccionados = new Set();
	});

	$effect(() => {
		if (form?.success && form.flash) {
			flash = form.flash;
			showModal = false;
			seleccionados = new Set();
			invalidate('app:clientes');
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

	/** @param {string} valor */
	function cambiarFiltro(valor) {
		const url = new URL(page.url);
		if (valor === 'activos') url.searchParams.delete('estado');
		else url.searchParams.set('estado', valor);
		goto(url.pathname + url.search, { invalidateAll: true });
	}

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
		invalidate('app:clientes');
		const t = setTimeout(() => {
			flash = '';
		}, 4000);
		return () => clearTimeout(t);
	}

	/** @param {string} id */
	function toggleUno(id) {
		const next = new Set(seleccionados);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		seleccionados = next;
	}

	function togglePagina() {
		const next = new Set(seleccionados);
		if (todosPaginaSeleccionados) {
			for (const id of idsEliminablesPagina) next.delete(id);
		} else {
			for (const id of idsEliminablesPagina) next.add(id);
		}
		seleccionados = next;
	}

	function seleccionarFiltrados() {
		seleccionados = new Set(idsEliminablesFiltrados);
	}

	function limpiarSeleccion() {
		seleccionados = new Set();
	}

	function confirmarDesactivar(event) {
		if (!confirm('¿Desactivar este cliente? Dejará de aparecer en el listado activo.')) {
			event.preventDefault();
		}
	}

	/** @param {(typeof data.clientes)[number]} cliente */
	function confirmarEliminar(event, cliente) {
		if (cliente.puedeEliminar === false) {
			event.preventDefault();
			return;
		}
		if (
			!confirm(
				`¿Eliminar definitivamente a "${cliente.nombre}"? Esta acción no se puede deshacer.`
			)
		) {
			event.preventDefault();
		}
	}

	function confirmarEliminarVarios(event) {
		const n = seleccionados.size;
		if (n === 0) {
			event.preventDefault();
			return;
		}
		if (
			!confirm(
				`¿Eliminar definitivamente ${n} cliente(s) sin ventas? Esta acción no se puede deshacer.`
			)
		) {
			event.preventDefault();
		}
	}
</script>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<div>
		<h1 class="text-2xl font-semibold text-brand-ink">Clientes</h1>
		<p class="mt-1 text-sm text-slate-600">
			Administra tu cartera. Solo se pueden eliminar clientes sin ventas; si ya les vendiste,
			desactívalos.
		</p>
	</div>
	<button type="button" onclick={abrirCrear} class="btn-brand">+ Nuevo cliente</button>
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

{#if form?.errors?.rfc && form?.clienteInactivoId}
	<div class="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
		{form.errors.rfc}
		<a href="/clientes/{form.clienteInactivoId}" class="ml-1 font-medium underline">
			Ir al cliente inactivo
		</a>
	</div>
{/if}

<div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
	<input
		type="search"
		bind:value={busqueda}
		placeholder="Buscar por nombre, RFC o empresa…"
		class="w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
	/>
	<select
		class="rounded-md border border-slate-300 px-3 py-2 text-sm"
		value={filtro}
		onchange={(e) => cambiarFiltro(/** @type {HTMLSelectElement} */ (e.currentTarget).value)}
	>
		<option value="activos">Activos</option>
		<option value="inactivos">Inactivos</option>
		<option value="todos">Todos</option>
	</select>
</div>

{#if seleccionados.size > 0}
	<div
		class="mb-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
	>
		<p class="text-sm text-red-900">
			<strong>{seleccionados.size}</strong> seleccionado(s) sin ventas
		</p>
		<div class="flex flex-wrap gap-2">
			{#if seleccionados.size < idsEliminablesFiltrados.length}
				<button
					type="button"
					onclick={seleccionarFiltrados}
					class="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
				>
					Seleccionar todos los eliminables ({idsEliminablesFiltrados.length})
				</button>
			{/if}
			<button
				type="button"
				onclick={limpiarSeleccion}
				class="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
			>
				Limpiar
			</button>
			<form
				method="POST"
				action="?/eliminarVarios"
				onsubmit={confirmarEliminarVarios}
				use:enhance={() => {
					eliminandoLote = true;
					return async ({ update }) => {
						await update();
						eliminandoLote = false;
					};
				}}
			>
				{#each [...seleccionados] as id (id)}
					<input type="hidden" name="ids" value={id} />
				{/each}
				<button
					type="submit"
					disabled={eliminandoLote}
					class="rounded border border-red-400 bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
				>
					{eliminandoLote ? 'Eliminando…' : `Eliminar seleccionados (${seleccionados.size})`}
				</button>
			</form>
		</div>
	</div>
{/if}

<div class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
	<div class="overflow-x-auto">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
				<tr>
					<th class="w-10 px-3 py-3">
						<input
							type="checkbox"
							checked={todosPaginaSeleccionados}
							indeterminate={seleccionados.size > 0 &&
								!todosPaginaSeleccionados &&
								idsEliminablesPagina.some((id) => seleccionados.has(id))}
							disabled={idsEliminablesPagina.length === 0}
							onchange={togglePagina}
							aria-label="Seleccionar eliminables de la página"
							class="h-4 w-4 rounded border-slate-300 disabled:opacity-40"
						/>
					</th>
					<th class="px-4 py-3">Nombre</th>
					<th class="px-4 py-3">Empresa</th>
					<th class="px-4 py-3">RFC</th>
					<th class="px-4 py-3">Correo</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3">Alta</th>
					<th class="px-4 py-3 text-right">Acciones</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each clientesPagina as cliente (cliente.id)}
					<tr
						class="hover:bg-slate-50 {!cliente.activo ? 'bg-slate-50/80' : ''} {seleccionados.has(
							cliente.id
						)
							? 'bg-red-50/60'
							: ''}"
					>
						<td class="px-3 py-3">
							{#if cliente.puedeEliminar !== false}
								<input
									type="checkbox"
									checked={seleccionados.has(cliente.id)}
									onchange={() => toggleUno(cliente.id)}
									aria-label="Seleccionar {cliente.nombre}"
									class="h-4 w-4 rounded border-slate-300"
								/>
							{:else}
								<span
									class="inline-flex text-slate-400"
									title="Tiene ventas: no se puede eliminar"
									aria-label="No eliminable"
								>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										viewBox="0 0 20 20"
										fill="currentColor"
										class="h-4 w-4"
										aria-hidden="true"
									>
										<path
											fill-rule="evenodd"
											d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
											clip-rule="evenodd"
										/>
									</svg>
								</span>
							{/if}
						</td>
						<td class="px-4 py-3 font-medium text-slate-900">{cliente.nombre}</td>
						<td class="px-4 py-3 text-slate-600">{cliente.empresa || '—'}</td>
						<td class="px-4 py-3 font-mono text-xs text-slate-600">{cliente.rfc || '—'}</td>
						<td class="px-4 py-3 text-slate-600">{cliente.correo}</td>
						<td class="px-4 py-3">
							{#if cliente.activo}
								<span
									class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
								>
									Activo
								</span>
							{:else}
								<span
									class="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
								>
									Inactivo
								</span>
							{/if}
						</td>
						<td class="px-4 py-3 text-slate-600">{formatFecha(cliente.creadoEn)}</td>
						<td class="px-4 py-3">
							<div class="flex justify-end gap-2">
								<a
									href="/clientes/{cliente.id}"
									class="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
								>
									Ver
								</a>
								{#if cliente.activo}
									<button
										type="button"
										onclick={() => abrirEditar(cliente)}
										class="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
									>
										Editar
									</button>
									{#if cliente.puedeEliminar === false}
										<form
											method="POST"
											action="?/desactivar"
											onsubmit={confirmarDesactivar}
											use:enhance
										>
											<input type="hidden" name="id" value={cliente.id} />
											<button
												type="submit"
												class="rounded border border-amber-300 px-2 py-1 text-xs text-amber-800 hover:bg-amber-50"
											>
												Desactivar
											</button>
										</form>
									{:else}
										<form
											method="POST"
											action="?/eliminar"
											onsubmit={(e) => confirmarEliminar(e, cliente)}
											use:enhance
										>
											<input type="hidden" name="id" value={cliente.id} />
											<button
												type="submit"
												class="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
											>
												Eliminar
											</button>
										</form>
									{/if}
								{:else}
									<form method="POST" action="?/reactivar" use:enhance>
										<input type="hidden" name="id" value={cliente.id} />
										<button
											type="submit"
											class="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs text-emerald-800 hover:bg-emerald-100"
										>
											Reactivar
										</button>
									</form>
									{#if cliente.puedeEliminar !== false}
										<form
											method="POST"
											action="?/eliminar"
											onsubmit={(e) => confirmarEliminar(e, cliente)}
											use:enhance
										>
											<input type="hidden" name="id" value={cliente.id} />
											<button
												type="submit"
												class="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
											>
												Eliminar
											</button>
										</form>
									{/if}
								{/if}
							</div>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="8" class="px-4 py-8 text-center text-slate-500">
							No hay clientes que coincidan con el filtro o la búsqueda.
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

<script>
	import { enhance } from '$app/forms';
	import { BADGE_ESTADO } from '#lib/cotizacion/estados.js';

	let { data, form } = $props();

	const cliente = $derived(data.cliente);
	const kpis = $derived(data.kpis);
	const puedeEliminar = $derived(cliente.puedeEliminar !== false);

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', {
			style: 'currency',
			currency: 'MXN'
		}).format(n ?? 0);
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

	function confirmarDesactivar(event) {
		if (!confirm('¿Desactivar este cliente? Dejará de aparecer en el listado activo.')) {
			event.preventDefault();
		}
	}

	function confirmarEliminar(event) {
		if (!puedeEliminar) {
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
</script>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
	<div>
		<a href="/clientes" class="text-sm text-slate-500 hover:text-slate-800">← Volver a clientes</a>
		<h1 class="mt-2 text-2xl font-semibold text-brand-ink">{cliente.nombre}</h1>
		<p class="mt-1 text-sm text-slate-600">
			{cliente.empresa || 'Sin empresa'} · {cliente.activo ? 'Activo' : 'Inactivo'}
		</p>
	</div>

	<div class="flex flex-wrap gap-2">
		{#if cliente.activo}
			<form method="POST" action="?/desactivar" onsubmit={confirmarDesactivar} use:enhance>
				<button
					type="submit"
					class="rounded-md border border-amber-300 px-4 py-2 text-sm text-amber-800 hover:bg-amber-50"
				>
					Desactivar
				</button>
			</form>
		{:else}
			<form method="POST" action="?/reactivar" use:enhance>
				<button
					type="submit"
					class="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
				>
					Reactivar
				</button>
			</form>
		{/if}
		{#if puedeEliminar}
			<form method="POST" action="?/eliminar" onsubmit={confirmarEliminar} use:enhance>
				<button
					type="submit"
					class="rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
				>
					Eliminar
				</button>
			</form>
		{:else}
			<span
				class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-500"
				title="Este cliente ya tiene ventas. Solo se puede desactivar."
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
				Con ventas · no se elimina
			</span>
		{/if}
	</div>
</div>

{#if form?.error}
	<div class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{form.error}</div>
{/if}

<div class="mb-6 grid gap-4 sm:grid-cols-3">
	<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Total facturado</p>
		<p class="mt-2 text-2xl font-semibold text-brand-ink">{money(kpis.totalFacturado)}</p>
	</div>
	<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Total cobrado</p>
		<p class="mt-2 text-2xl font-semibold text-emerald-700">{money(kpis.totalCobrado)}</p>
	</div>
	<div class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
		<p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Pendiente</p>
		<p class="mt-2 text-2xl font-semibold text-amber-700">{money(kpis.totalPendiente)}</p>
	</div>
</div>

<section class="mb-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
	<h2 class="mb-4 text-lg font-semibold text-slate-900">Datos del cliente</h2>
	<dl class="grid gap-4 sm:grid-cols-2">
		<div>
			<dt class="text-xs font-medium text-slate-500 uppercase">Correo</dt>
			<dd class="mt-1 text-sm text-slate-900">{cliente.correo}</dd>
		</div>
		<div>
			<dt class="text-xs font-medium text-slate-500 uppercase">Teléfono</dt>
			<dd class="mt-1 text-sm text-slate-900">{cliente.telefono || '—'}</dd>
		</div>
		<div>
			<dt class="text-xs font-medium text-slate-500 uppercase">RFC</dt>
			<dd class="mt-1 font-mono text-sm text-slate-900">{cliente.rfc || '—'}</dd>
		</div>
		<div>
			<dt class="text-xs font-medium text-slate-500 uppercase">Alta</dt>
			<dd class="mt-1 text-sm text-slate-900">{formatFecha(cliente.creadoEn)}</dd>
		</div>
		<div class="sm:col-span-2">
			<dt class="text-xs font-medium text-slate-500 uppercase">Dirección</dt>
			<dd class="mt-1 text-sm text-slate-900">{cliente.direccion || '—'}</dd>
		</div>
		<div class="sm:col-span-2">
			<dt class="text-xs font-medium text-slate-500 uppercase">Notas</dt>
			<dd class="mt-1 text-sm whitespace-pre-wrap text-slate-900">{cliente.notas || '—'}</dd>
		</div>
	</dl>
</section>

<section class="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
	<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
		<h2 class="text-lg font-semibold text-slate-900">Cotizaciones</h2>
		{#if cliente.activo}
			<a href="/cotizaciones/nueva?clienteId={cliente.id}" class="btn-brand text-xs sm:text-sm">
				+ Nueva cotización
			</a>
		{/if}
	</div>
	<div class="overflow-x-auto">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Número</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3">Fecha</th>
					<th class="px-4 py-3 text-right">Total</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each cliente.cotizaciones as cot (cot.id)}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-3">
							<a
								href="/cotizaciones/{cot.id}"
								class="font-medium text-brand-red-dark hover:underline"
							>
								{cot.numero}
							</a>
						</td>
						<td class="px-4 py-3">
							<span
								class="rounded-full px-2 py-0.5 text-xs font-medium {BADGE_ESTADO[cot.estado] ??
									'bg-slate-100 text-slate-700'}"
							>
								{cot.estado}
							</span>
						</td>
						<td class="px-4 py-3 text-slate-600">{formatFecha(cot.fecha)}</td>
						<td class="px-4 py-3 text-right font-medium text-slate-900">{money(cot.total)}</td>
					</tr>
				{:else}
					<tr>
						<td colspan="4" class="px-4 py-10 text-center">
							<p class="text-slate-500">Este cliente aún no tiene cotizaciones.</p>
							{#if cliente.activo}
								<a
									href="/cotizaciones/nueva?clienteId={cliente.id}"
									class="btn-brand mt-4 inline-flex"
								>
									Crear cotización
								</a>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

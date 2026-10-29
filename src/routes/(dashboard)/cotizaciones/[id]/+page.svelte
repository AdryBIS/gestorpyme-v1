<script>
	import { enhance } from '$app/forms';
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import {
		BADGE_ESTADO,
		transicionesDesde,
		puedeRegistrarPago,
		estaLiquidada
	} from '#lib/cotizacion/estados.js';
	let { data, form } = $props();

	let showPago = $state(false);
	let confirmDelete = $state(false);
	/** @type {string | null} */
	let pagoAEliminar = $state(null);
	let flash = $state('');
	let avisoError = $state('');

	const cot = $derived(data.cotizacion);
	const resumen = $derived(data.resumenPagos);
	const siguientes = $derived(transicionesDesde(cot.estado));
	const erroresPago = $derived(form?.action === 'registrarPago' ? (form.errors ?? {}) : {});
	const puedeEliminarPagos = $derived(
		['APROBADA', 'FACTURADA', 'PAGADA'].includes(cot.estado)
	);
	const puedePagar = $derived(puedeRegistrarPago(cot.estado) && resumen.pendiente > 0);

	const colorPendiente = $derived.by(() => {
		if (resumen.pendiente <= 0) return 'text-emerald-700';
		if (resumen.pendiente < resumen.total) return 'text-amber-700';
		return 'text-red-700';
	});

	$effect(() => {
		if (data.avisoCorreo) {
			avisoError = 'Error al enviar correo';
			const clean = page.url.pathname;
			goto(clean, { replaceState: true, noScroll: true, keepFocus: true });
		}
	});

	$effect(() => {
		if (form?.success && form.flash) {
			flash = form.flash;
			avisoError = '';
			showPago = false;
			confirmDelete = false;
			pagoAEliminar = null;
			invalidate('app:cotizacion:' + cot.id);
			const t = setTimeout(() => (flash = ''), 4000);
			return () => clearTimeout(t);
		}
		if (form?.action === 'registrarPago' && form.errors) {
			showPago = true;
		}
		if (form?.error) {
			avisoError = form.error;
		}
	});

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	/** @param {string | null} iso */
	function formatFecha(iso) {
		if (!iso) return '—';
		return new Date(iso).toLocaleString('es-MX', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatFechaCorta(iso) {
		if (!iso) return '—';
		return new Date(iso).toLocaleDateString('es-MX', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	/** @param {string} id */
	function pedirEliminar(id) {
		pagoAEliminar = id;
		confirmDelete = true;
	}

	const hoy = new Date().toISOString().slice(0, 10);
</script>

<div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
	<div>
		<a href="/cotizaciones" class="text-sm text-slate-500 hover:text-slate-800">← Volver</a>
		<div class="mt-2 flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-semibold text-brand-ink">{cot.numero}</h1>
			<span
				class="rounded-full px-2.5 py-0.5 text-xs font-medium {BADGE_ESTADO[cot.estado] ??
					'bg-slate-100 text-slate-700'}"
			>
				{cot.estado}
			</span>
		</div>
		<p class="mt-1 text-sm text-slate-600">
			{cot.cliente?.nombre ?? 'Sin cliente'}
			{#if cot.cliente?.empresa}
				· {cot.cliente.empresa}
			{/if}
		</p>
	</div>

	<div class="flex flex-wrap gap-2">
		<a
			href="/cotizaciones/{cot.id}/pdf"
			target="_blank"
			rel="noopener"
			class="rounded-md border border-brand-red/40 bg-brand-red-soft px-3 py-1.5 text-sm text-brand-red-dark hover:bg-brand-red-soft"
		>
			Ver PDF
		</a>
		{#if cot.estado === 'BORRADOR'}
			<a
				href="/cotizaciones/{cot.id}/editar"
				class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
			>
				Editar
			</a>
		{/if}
		{#if siguientes.length}
			<form
				method="POST"
				action="?/cambiarEstado"
				class="flex flex-wrap gap-2"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') await invalidate('app:cotizacion:' + cot.id);
					};
				}}
			>
				{#each siguientes as estado}
					<button
						type="submit"
						name="estado"
						value={estado}
						class="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
					>
						→ {estado}
					</button>
				{/each}
			</form>
		{/if}
	</div>
</div>

{#if flash}
	<div
		class="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
	>
		{flash}
	</div>
{/if}

{#if avisoError || form?.error}
	<div class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
		{avisoError || form?.error}
	</div>
{/if}

<div class="mb-6 grid gap-4 lg:grid-cols-3">
	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
		<h2 class="mb-4 text-lg font-semibold">Detalle</h2>
		<dl class="grid gap-3 text-sm sm:grid-cols-2">
			<div>
				<dt class="text-xs font-medium text-slate-500 uppercase">Fecha</dt>
				<dd class="mt-1">{formatFechaCorta(cot.fecha)}</dd>
			</div>
			<div>
				<dt class="text-xs font-medium text-slate-500 uppercase">Vencimiento</dt>
				<dd class="mt-1">{formatFechaCorta(cot.vencimiento)}</dd>
			</div>
			<div>
				<dt class="text-xs font-medium tracking-wide text-slate-500 uppercase">Inicio estimado</dt>
				<dd class="mt-1">{formatFechaCorta(cot.fechaInicioEstimada)}</dd>
			</div>
			<div>
				<dt class="text-xs font-medium text-slate-500 uppercase">Correo cliente</dt>
				<dd class="mt-1">{cot.cliente?.correo ?? '—'}</dd>
			</div>
			<div>
				<dt class="text-xs font-medium text-slate-500 uppercase">Teléfono</dt>
				<dd class="mt-1">{cot.cliente?.telefono ?? '—'}</dd>
			</div>
			{#if cot.notas}
				<div class="sm:col-span-2">
					<dt class="text-xs font-medium text-slate-500 uppercase">Notas</dt>
					<dd class="mt-1 whitespace-pre-wrap">{cot.notas}</dd>
				</div>
			{/if}
		</dl>

		<div class="mt-6 overflow-x-auto">
			<table class="min-w-full text-sm">
				<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
					<tr>
						<th class="px-3 py-2">Concepto</th>
						<th class="px-3 py-2 text-right">Cant.</th>
						<th class="px-3 py-2 text-right">P. unit.</th>
						<th class="px-3 py-2 text-right">Subtotal</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each cot.conceptos as c}
						<tr>
							<td class="px-3 py-2">{c.descripcion}</td>
							<td class="px-3 py-2 text-right">{c.cantidad}</td>
							<td class="px-3 py-2 text-right">{money(c.precioUnitario)}</td>
							<td class="px-3 py-2 text-right font-medium">{money(c.subtotal)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="mt-4 flex flex-col items-end gap-1 text-sm">
			<p>Subtotal: <strong>{money(cot.subtotal)}</strong></p>
			<p>IVA: <strong>{money(cot.iva)}</strong></p>
			<p class="text-base">Total: <strong>{money(cot.total)}</strong></p>
		</div>
	</section>

	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="text-lg font-semibold">Pagos</h2>
			{#if puedePagar}
				<button
					type="button"
					onclick={() => (showPago = true)}
					class="rounded-md bg-brand-red px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-red-dark"
				>
					Registrar pago
				</button>
			{:else if estaLiquidada(cot.estado)}
				<span class="text-xs text-slate-500">Liquidada (FACTURADA)</span>
			{:else}
				<span class="text-xs text-slate-500">Registra pagos en APROBADA; al 100% pasa a FACTURADA</span>
			{/if}
		</div>

		<div class="mb-4 space-y-2 text-sm">
			<p class="flex justify-between">
				<span class="text-slate-500">Total</span>
				<span class="font-medium">{money(resumen.total)}</span>
			</p>
			<p class="flex justify-between">
				<span class="text-slate-500">Pagado</span>
				<span class="font-medium text-emerald-700">{money(resumen.pagado)}</span>
			</p>
			<p class="flex justify-between border-t border-slate-100 pt-2">
				<span class="text-slate-500">Pendiente</span>
				<span class="font-semibold {colorPendiente}">{money(resumen.pendiente)}</span>
			</p>
		</div>

		<ul class="space-y-2 text-sm">
			{#each cot.pagos as pago}
				<li class="rounded-md border border-slate-100 px-3 py-2">
					<div class="flex items-start justify-between gap-2">
						<div>
							<div class="flex justify-between gap-3 font-medium">
								<span>{money(pago.monto)}</span>
								<span class="text-xs font-normal text-slate-500">{pago.metodo}</span>
							</div>
							<p class="text-xs text-slate-500">{formatFechaCorta(pago.fecha)}</p>
							{#if pago.referencia}
								<p class="text-xs text-slate-400">Ref: {pago.referencia}</p>
							{/if}
						</div>
						{#if puedeEliminarPagos}
							<button
								type="button"
								onclick={() => pedirEliminar(pago.id)}
								class="shrink-0 rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
							>
								Eliminar
							</button>
						{/if}
					</div>
				</li>
			{:else}
				<li class="text-slate-500">Sin pagos registrados.</li>
			{/each}
		</ul>
	</section>
</div>

<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
	<h2 class="mb-4 text-lg font-semibold">Historial de estados</h2>
	<ol class="space-y-3">
		{#each cot.historial as h}
			<li class="flex gap-3 text-sm">
				<div class="mt-1 h-2 w-2 shrink-0 rounded-full bg-slate-400"></div>
				<div>
					<p class="font-medium text-slate-900">
						{#if h.estadoAnterior}
							{h.estadoAnterior} → {h.estadoNuevo}
						{:else}
							{h.estadoNuevo}
						{/if}
					</p>
					<p class="text-xs text-slate-500">{formatFecha(h.creadoEn)}</p>
					{#if h.nota}
						<p class="text-xs text-slate-600">{h.nota}</p>
					{/if}
				</div>
			</li>
		{:else}
			<li class="text-slate-500">Sin historial.</li>
		{/each}
	</ol>
</section>

{#if showPago}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
		<div class="w-full max-w-md rounded-lg bg-white shadow-xl">
			<div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
				<h3 class="text-lg font-semibold">Registrar pago</h3>
				<button type="button" class="text-slate-500" onclick={() => (showPago = false)}>✕</button>
			</div>
			<form
				method="POST"
				action="?/registrarPago"
				class="space-y-4 p-5"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update({ reset: false });
						if (result.type === 'success') {
							showPago = false;
							await invalidate('app:cotizacion:' + cot.id);
							await invalidate('app:cobranza');
						}
					};
				}}
			>
				{#if erroresPago.monto || erroresPago.fecha || erroresPago._form}
					<p class="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
						{erroresPago.monto || erroresPago.fecha || erroresPago._form}
					</p>
				{/if}

				<div>
					<label class="mb-1 block text-sm font-medium" for="monto">Monto (MXN)</label>
					<input
						id="monto"
						name="monto"
						type="number"
						step="0.01"
						min="0.01"
						max={resumen.pendiente}
						required
						value={form?.values?.monto ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label class="mb-1 block text-sm font-medium" for="fechaPago">Fecha</label>
					<input
						id="fechaPago"
						name="fecha"
						type="date"
						required
						min={cot.fecha.slice(0, 10)}
						value={form?.values?.fecha ?? hoy}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>
				<div>
					<label class="mb-1 block text-sm font-medium" for="metodo">Método</label>
					<select
						id="metodo"
						name="metodo"
						required
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
					>
						<option value="TRANSFERENCIA">Transferencia</option>
						<option value="EFECTIVO">Efectivo</option>
						<option value="CHEQUE">Cheque</option>
						<option value="TARJETA">Tarjeta</option>
					</select>
				</div>
				<div>
					<label class="mb-1 block text-sm font-medium" for="referencia">Referencia</label>
					<input
						id="referencia"
						name="referencia"
						value={form?.values?.referencia ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>
				<div class="flex justify-end gap-2">
					<button
						type="button"
						onclick={() => (showPago = false)}
						class="rounded-md border border-slate-300 px-4 py-2 text-sm"
					>
						Cancelar
					</button>
					<button
						type="submit"
						class="btn-brand"
					>
						Guardar pago
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

{#if confirmDelete && pagoAEliminar}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
		<div class="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl">
			<h3 class="text-lg font-semibold text-slate-900">Eliminar pago</h3>
			<p class="mt-2 text-sm text-slate-600">
				¿Seguro que deseas eliminar este pago? Esta acción no se puede deshacer.
				{#if estaLiquidada(cot.estado)}
					Si queda saldo pendiente, la cotización volverá a APROBADA.
				{/if}
			</p>
			<form
				method="POST"
				action="?/eliminarPago"
				class="mt-5 flex justify-end gap-2"
				use:enhance={() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') {
							confirmDelete = false;
							pagoAEliminar = null;
							await invalidate('app:cotizacion:' + cot.id);
							await invalidate('app:cobranza');
						}
					};
				}}
			>
				<input type="hidden" name="pagoId" value={pagoAEliminar} />
				<button
					type="button"
					onclick={() => {
						confirmDelete = false;
						pagoAEliminar = null;
					}}
					class="rounded-md border border-slate-300 px-4 py-2 text-sm"
				>
					Cancelar
				</button>
				<button
					type="submit"
					class="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
				>
					Eliminar
				</button>
			</form>
		</div>
	</div>
{/if}

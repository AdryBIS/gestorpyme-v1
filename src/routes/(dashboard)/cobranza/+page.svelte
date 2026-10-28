<script>
	import { enhance } from '$app/forms';

	let { data, form } = $props();

	let flash = $state('');
	/** @type {null | (typeof data.filas)[number]} */
	let preview = $state(null);
	let enviando = $state(false);

	$effect(() => {
		if (form?.success && form.flash) {
			flash = form.flash;
			preview = null;
			enviando = false;
			const t = setTimeout(() => (flash = ''), 4000);
			return () => clearTimeout(t);
		}
		if (form?.error) {
			enviando = false;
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

	/** @param {(typeof data.filas)[number]} fila */
	function abrirPreview(fila) {
		preview = fila;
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
							<button
								type="button"
								onclick={() => abrirPreview(fila)}
								class="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
							>
								Enviar recordatorio
							</button>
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

{#if preview}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
		<div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-xl">
			<div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
				<h2 class="text-lg font-semibold text-slate-900">Preview del recordatorio</h2>
				<button
					type="button"
					class="text-slate-400 hover:text-slate-700"
					onclick={() => (preview = null)}
					aria-label="Cerrar"
				>
					✕
				</button>
			</div>
			<div class="space-y-3 px-5 py-4 text-sm text-slate-700">
				<p>
					Se enviará a <strong>{preview.clienteCorreo}</strong> (
					{preview.clienteNombre}).
				</p>
				<div class="rounded-md border border-slate-200 bg-slate-50 p-4">
					<p class="font-semibold text-slate-900">Recordatorio de pago</p>
					<p class="mt-2">Estimado/a <strong>{preview.clienteNombre}</strong>,</p>
					<p class="mt-1">
						Le recordamos el saldo pendiente de la cotización
						<strong>{preview.numero}</strong> del {formatFecha(preview.fecha)}.
					</p>
					<p class="mt-3 text-lg font-bold text-amber-800">
						{money(preview.saldoPendiente)}
					</p>
					{#if data.transferencia}
						<div class="mt-3 border-t border-slate-200 pt-3 text-xs text-slate-600">
							<p class="font-semibold text-slate-800">Datos para transferencia</p>
							{#if data.transferencia.beneficiario}
								<p>Beneficiario: {data.transferencia.beneficiario}</p>
							{/if}
							{#if data.transferencia.banco}
								<p>Banco: {data.transferencia.banco}</p>
							{/if}
							{#if data.transferencia.clabe}
								<p>CLABE: {data.transferencia.clabe}</p>
							{/if}
						</div>
					{:else}
						<p class="mt-3 text-xs text-slate-500">
							Sin datos de transferencia configurados (opcional en Render:
							DESPACHO_BANCO, DESPACHO_CLABE, DESPACHO_BENEFICIARIO).
						</p>
					{/if}
				</div>
				<p class="text-xs text-slate-500">Máximo 1 recordatorio por día al mismo cliente.</p>
			</div>
			<div class="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
				<button
					type="button"
					class="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
					onclick={() => (preview = null)}
					disabled={enviando}
				>
					Cancelar
				</button>
				<form
					method="POST"
					action="?/enviarRecordatorio"
					use:enhance={() => {
						enviando = true;
						return async ({ update }) => {
							await update();
						};
					}}
				>
					<input type="hidden" name="cotizacionId" value={preview.id} />
					<button
						type="submit"
						class="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-800 disabled:opacity-60"
						disabled={enviando}
					>
						{enviando ? 'Enviando…' : 'Confirmar envío'}
					</button>
				</form>
			</div>
		</div>
	</div>
{/if}

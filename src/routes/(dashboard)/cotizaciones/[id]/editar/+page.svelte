<script>
	import { enhance } from '$app/forms';
	import ClienteCombobox from '#lib/components/ClienteCombobox.svelte';

	let { data, form } = $props();

	const IVA_TASA = 0.16;
	const cot = data.cotizacion;
	const valores = form?.values;

	let clienteId = $state(valores?.clienteId ?? cot.clienteId);
	let fecha = $state(valores?.fecha ?? cot.fecha);
	let vencimiento = $state(valores?.vencimiento ?? cot.vencimiento);
	let fechaInicioEstimada = $state(
		valores?.fechaInicioEstimada ?? cot.fechaInicioEstimada ?? ''
	);
	let notas = $state(valores?.notas ?? cot.notas);
	/** @type {Array<{ descripcion: string, cantidad: number, precioUnitario: number }>} */
	let conceptos = $state(
		valores?.conceptos?.length
			? valores.conceptos
			: cot.conceptos.length
				? cot.conceptos
				: [{ descripcion: '', cantidad: 1, precioUnitario: 0 }]
	);

	const lineas = $derived(
		conceptos.map((c) => ({
			...c,
			subtotal: Number(((Number(c.cantidad) || 0) * (Number(c.precioUnitario) || 0)).toFixed(2))
		}))
	);

	const subtotal = $derived(Number(lineas.reduce((acc, l) => acc + l.subtotal, 0).toFixed(2)));
	const iva = $derived(Number((subtotal * IVA_TASA).toFixed(2)));
	const total = $derived(Number((subtotal + iva).toFixed(2)));
	const errores = $derived(form?.errors ?? {});
	let enviando = $state(false);

	function agregarConcepto() {
		conceptos = [...conceptos, { descripcion: '', cantidad: 1, precioUnitario: 0 }];
	}

	/** @param {number} index */
	function quitarConcepto(index) {
		if (conceptos.length <= 1) return;
		conceptos = conceptos.filter((_, i) => i !== index);
	}

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}
</script>

<div class="mb-6">
	<a href="/cotizaciones/{cot.id}" class="text-sm text-slate-500 hover:text-slate-800">← Volver</a>
	<h1 class="mt-2 text-2xl font-semibold text-brand-ink">Editar cotización</h1>
	<p class="mt-1 text-sm text-slate-600">
		Folio: <span class="font-mono font-medium">{cot.numero}</span> · Solo editable en BORRADOR
	</p>
</div>

{#if errores._form}
	<div class="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{errores._form}</div>
{/if}

<form
	method="POST"
	action="?/guardar"
	class="space-y-6"
	use:enhance={() => {
		enviando = true;
		return async ({ update }) => {
			await update();
			enviando = false;
		};
	}}
>
	<input type="hidden" name="conceptos" value={JSON.stringify(conceptos)} />

	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-lg font-semibold">Datos generales</h2>
		<div class="grid gap-4 sm:grid-cols-2">
			<div class="sm:col-span-2">
				<ClienteCombobox
					clientes={data.clientes}
					bind:value={clienteId}
					required
					error={errores.clienteId ?? ''}
				/>
			</div>

			<div>
				<label class="mb-1 block text-sm font-medium text-slate-700" for="fecha">Fecha</label>
				<input
					id="fecha"
					name="fecha"
					type="date"
					bind:value={fecha}
					required
					class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
				/>
				{#if errores.fecha}
					<p class="mt-1 text-xs text-red-600">{errores.fecha}</p>
				{/if}
			</div>

			<div>
				<label class="mb-1 block text-sm font-medium text-slate-700" for="vencimiento">
					Vencimiento <span class="text-red-500">*</span>
				</label>
				<input
					id="vencimiento"
					name="vencimiento"
					type="date"
					required
					bind:value={vencimiento}
					class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
				/>
				{#if errores.vencimiento}
					<p class="mt-1 text-xs text-red-600">{errores.vencimiento}</p>
				{/if}
			</div>

			<div>
				<label class="mb-1 block text-sm font-medium text-slate-700" for="fechaInicioEstimada">
					Inicio estimado <span class="text-red-500">*</span>
				</label>
				<input
					id="fechaInicioEstimada"
					name="fechaInicioEstimada"
					type="date"
					required
					bind:value={fechaInicioEstimada}
					class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
				/>
				{#if errores.fechaInicioEstimada}
					<p class="mt-1 text-xs text-red-600">{errores.fechaInicioEstimada}</p>
				{/if}
			</div>

			<div class="sm:col-span-2">
				<label class="mb-1 block text-sm font-medium text-slate-700" for="notas">Notas</label>
				<textarea
					id="notas"
					name="notas"
					rows="2"
					bind:value={notas}
					class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
				></textarea>
			</div>
		</div>
	</section>

	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="text-lg font-semibold">Conceptos</h2>
			<button
				type="button"
				onclick={agregarConcepto}
				class="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
			>
				+ Agregar concepto
			</button>
		</div>

		{#if errores.conceptos}
			<p class="mb-3 text-xs text-red-600">{errores.conceptos}</p>
		{/if}

		<div class="space-y-3 sm:hidden">
			{#each conceptos as concepto, i}
				<div class="rounded-md border border-slate-200 p-3">
					<div class="mb-2 flex items-start justify-between gap-2">
						<label class="text-xs font-medium text-slate-500" for="desc-e-{i}">Descripción</label>
						<button
							type="button"
							onclick={() => quitarConcepto(i)}
							class="text-slate-400 hover:text-red-600"
							aria-label="Quitar"
						>
							✕
						</button>
					</div>
					<input
						id="desc-e-{i}"
						bind:value={concepto.descripcion}
						placeholder="Descripción"
						class="mb-2 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
					/>
					{#if errores[`conceptos.${i}.descripcion`]}
						<p class="mb-2 text-xs text-red-600">{errores[`conceptos.${i}.descripcion`]}</p>
					{/if}
					<div class="grid grid-cols-2 gap-2">
						<div>
							<label class="mb-1 block text-xs text-slate-500" for="cant-e-{i}">Cantidad</label>
							<input
								id="cant-e-{i}"
								type="number"
								min="1"
								step="1"
								bind:value={concepto.cantidad}
								class="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
							/>
							{#if errores[`conceptos.${i}.cantidad`]}
								<p class="mt-1 text-xs text-red-600">{errores[`conceptos.${i}.cantidad`]}</p>
							{/if}
						</div>
						<div>
							<label class="mb-1 block text-xs text-slate-500" for="pu-e-{i}">P. unitario</label>
							<input
								id="pu-e-{i}"
								type="number"
								min="0"
								step="0.01"
								bind:value={concepto.precioUnitario}
								class="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
							/>
						</div>
					</div>
					<p class="mt-2 text-right text-sm font-medium">
						Subtotal: {money(lineas[i]?.subtotal ?? 0)}
					</p>
				</div>
			{/each}
		</div>

		<div class="hidden overflow-x-auto sm:block">
			<table class="min-w-full text-sm">
				<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
					<tr>
						<th class="px-3 py-2">Descripción</th>
						<th class="w-28 px-3 py-2">Cantidad</th>
						<th class="w-36 px-3 py-2">P. unitario</th>
						<th class="w-32 px-3 py-2 text-right">Subtotal</th>
						<th class="w-16 px-3 py-2"></th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each conceptos as concepto, i}
						<tr>
							<td class="px-3 py-2">
								<input
									bind:value={concepto.descripcion}
									placeholder="Descripción"
									class="w-full rounded border border-slate-300 px-2 py-1.5"
								/>
								{#if errores[`conceptos.${i}.descripcion`]}
									<p class="mt-1 text-xs text-red-600">
										{errores[`conceptos.${i}.descripcion`]}
									</p>
								{/if}
							</td>
							<td class="px-3 py-2">
								<input
									type="number"
									min="1"
									step="1"
									bind:value={concepto.cantidad}
									class="w-full rounded border border-slate-300 px-2 py-1.5"
								/>
								{#if errores[`conceptos.${i}.cantidad`]}
									<p class="mt-1 text-xs text-red-600">{errores[`conceptos.${i}.cantidad`]}</p>
								{/if}
							</td>
							<td class="px-3 py-2">
								<input
									type="number"
									min="0"
									step="0.01"
									bind:value={concepto.precioUnitario}
									class="w-full rounded border border-slate-300 px-2 py-1.5"
								/>
							</td>
							<td class="px-3 py-2 text-right font-medium">{money(lineas[i]?.subtotal ?? 0)}</td>
							<td class="px-3 py-2 text-center">
								<button
									type="button"
									onclick={() => quitarConcepto(i)}
									class="text-slate-400 hover:text-red-600"
									aria-label="Quitar"
								>
									✕
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="mt-4 flex flex-col items-end gap-1 text-sm">
			<p class="text-slate-600">
				Subtotal: <span class="font-medium text-slate-900">{money(subtotal)}</span>
			</p>
			<p class="text-slate-600">
				IVA (16%): <span class="font-medium text-slate-900">{money(iva)}</span>
			</p>
			<p class="text-base font-semibold text-slate-900">Total: {money(total)}</p>
		</div>
	</section>

	<div class="flex flex-wrap justify-end gap-3">
		<a
			href="/cotizaciones/{cot.id}"
			class="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
		>
			Cancelar
		</a>
		<button
			type="submit"
			name="intent"
			value="borrador"
			disabled={enviando}
			class="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60"
		>
			Guardar borrador
		</button>
		<button
			type="submit"
			name="intent"
			value="enviar"
			class="btn-brand disabled:opacity-60"
			disabled={enviando}
		>
			{enviando ? 'Guardando…' : 'Enviar al cliente'}
		</button>
	</div>
</form>

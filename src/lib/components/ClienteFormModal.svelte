<script>
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';

	let {
		open = false,
		mode = 'crear',
		values = {},
		errors = {},
		onclose = () => {},
		onsuccess = () => {}
	} = $props();

	const titulo = $derived(mode === 'editar' ? 'Editar cliente' : 'Nuevo cliente');
	const action = $derived(mode === 'editar' ? '?/editar' : '?/crear');
	let enviando = $state(false);
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
		<div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-xl">
			<div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
				<h2 class="text-lg font-semibold text-slate-900">{titulo}</h2>
				<button
					type="button"
					class="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
					onclick={onclose}
					aria-label="Cerrar"
				>
					✕
				</button>
			</div>

			<form
				method="POST"
				action={action}
				class="space-y-4 p-5"
				use:enhance={() => {
					enviando = true;
					return async ({ result, update }) => {
						await update({ reset: false });
						enviando = false;
						if (result.type === 'success') {
							await invalidate('app:clientes');
							onsuccess(result.data);
						}
					};
				}}
			>
				{#if mode === 'editar'}
					<input type="hidden" name="id" value={values.id ?? ''} />
				{/if}

				{#if errors._form}
					<p class="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{errors._form}</p>
				{/if}

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="nombre">
						Nombre <span class="text-red-500">*</span>
					</label>
					<input
						id="nombre"
						name="nombre"
						required
						value={values.nombre ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
					/>
					{#if errors.nombre}
						<p class="mt-1 text-xs text-red-600">{errors.nombre}</p>
					{/if}
				</div>

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="empresa">Empresa</label>
					<input
						id="empresa"
						name="empresa"
						value={values.empresa ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
					/>
					{#if errors.empresa}
						<p class="mt-1 text-xs text-red-600">{errors.empresa}</p>
					{/if}
				</div>

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="rfc">RFC</label>
					<input
						id="rfc"
						name="rfc"
						maxlength="13"
						value={values.rfc ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase outline-none focus:border-slate-500"
					/>
					{#if errors.rfc}
						<p class="mt-1 text-xs text-red-600">{errors.rfc}</p>
					{/if}
				</div>

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="correo">
						Correo <span class="text-red-500">*</span>
					</label>
					<input
						id="correo"
						name="correo"
						type="email"
						required
						value={values.correo ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
					/>
					{#if errors.correo}
						<p class="mt-1 text-xs text-red-600">{errors.correo}</p>
					{/if}
				</div>

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="telefono"
						>Teléfono</label
					>
					<input
						id="telefono"
						name="telefono"
						type="tel"
						inputmode="numeric"
						pattern="[0-9\\s\\-()]*"
						maxlength="14"
						placeholder="10 dígitos"
						value={values.telefono ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
					/>
					<p class="mt-1 text-xs text-slate-500">Solo números · 10 dígitos</p>
					{#if errors.telefono}
						<p class="mt-1 text-xs text-red-600">{errors.telefono}</p>
					{/if}
				</div>

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="direccion"
						>Dirección</label
					>
					<input
						id="direccion"
						name="direccion"
						value={values.direccion ?? ''}
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
					/>
					{#if errors.direccion}
						<p class="mt-1 text-xs text-red-600">{errors.direccion}</p>
					{/if}
				</div>

				<div>
					<label class="mb-1 block text-sm font-medium text-slate-700" for="notas">Notas</label>
					<textarea
						id="notas"
						name="notas"
						rows="3"
						class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
						>{values.notas ?? ''}</textarea
					>
					{#if errors.notas}
						<p class="mt-1 text-xs text-red-600">{errors.notas}</p>
					{/if}
				</div>

				<div class="flex justify-end gap-2 pt-2">
					<button
						type="button"
						onclick={onclose}
						class="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
					>
						Cancelar
					</button>
					<button type="submit" class="btn-brand disabled:opacity-60" disabled={enviando}>
						{enviando
							? 'Guardando…'
							: mode === 'editar'
								? 'Guardar cambios'
								: 'Crear cliente'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

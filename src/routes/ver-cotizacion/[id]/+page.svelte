<script>
	let { data } = $props();
	const cot = $derived(data.cotizacion);

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	/** @param {string | null} iso */
	function formatFecha(iso) {
		if (!iso) return '—';
		return new Date(iso).toLocaleDateString('es-MX', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}
</script>

<div class="min-h-screen bg-slate-100 px-4 py-10">
	<div class="mx-auto max-w-2xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
		<div class="bg-indigo-600 px-6 py-5 text-white">
			<p class="text-sm text-indigo-100">{data.despachoNombre}</p>
			<h1 class="mt-1 text-2xl font-semibold">Cotización {cot.numero}</h1>
			<p class="mt-1 text-sm text-indigo-100">Fecha: {formatFecha(cot.fecha)}</p>
		</div>

		<div class="space-y-6 px-6 py-6">
			<section>
				<h2 class="text-sm font-semibold tracking-wide text-slate-500 uppercase">Cliente</h2>
				<p class="mt-1 font-medium text-slate-900">{cot.cliente.nombre}</p>
				{#if cot.cliente.empresa}
					<p class="text-sm text-slate-600">{cot.cliente.empresa}</p>
				{/if}
				{#if cot.cliente.rfc}
					<p class="text-sm text-slate-500">RFC: {cot.cliente.rfc}</p>
				{/if}
			</section>

			<section>
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
							<th class="py-2 pr-2">Descripción</th>
							<th class="py-2 text-center">Cant.</th>
							<th class="py-2 text-right">P. unit.</th>
							<th class="py-2 text-right">Subtotal</th>
						</tr>
					</thead>
					<tbody>
						{#each cot.conceptos as c}
							<tr class="border-b border-slate-100">
								<td class="py-2 pr-2 text-slate-800">{c.descripcion}</td>
								<td class="py-2 text-center text-slate-600">{c.cantidad}</td>
								<td class="py-2 text-right text-slate-600">{money(c.precioUnitario)}</td>
								<td class="py-2 text-right text-slate-800">{money(c.subtotal)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>

			<div class="rounded-md bg-indigo-50 px-4 py-3 text-right">
				<p class="text-sm text-slate-600">Subtotal: {money(cot.subtotal)}</p>
				<p class="text-sm text-slate-600">IVA (16%): {money(cot.iva)}</p>
				<p class="mt-1 text-xl font-bold text-indigo-700">Total: {money(cot.total)}</p>
			</div>

			{#if cot.vencimiento}
				<p class="text-sm text-slate-600">
					Vigencia hasta el <strong>{formatFecha(cot.vencimiento)}</strong>
				</p>
			{/if}
			{#if cot.fechaInicioEstimada}
				<p class="text-sm text-slate-600">
					Inicio estimado: <strong>{formatFecha(cot.fechaInicioEstimada)}</strong>
				</p>
			{/if}
			{#if cot.notas}
				<div class="rounded-md border-l-4 border-indigo-500 bg-slate-50 px-4 py-3 text-sm text-slate-700">
					{cot.notas}
				</div>
			{/if}

			<a
				href={data.pdfUrl}
				target="_blank"
				rel="noopener"
				class="inline-flex rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
			>
				Descargar PDF
			</a>
		</div>
	</div>
</div>

<script>
	import { onMount } from 'svelte';

	/**
	 * @typedef {{ label: string, total: number }} MesIngreso
	 * @typedef {{ estado: string, count: number }} EstadoCount
	 */

	/** @type {{ ingresosPorMes: MesIngreso[], cotsPorEstado: EstadoCount[] }} */
	let { ingresosPorMes, cotsPorEstado } = $props();

	/** @type {HTMLCanvasElement | undefined} */
	let barCanvas = $state();
	/** @type {HTMLCanvasElement | undefined} */
	let doughnutCanvas = $state();

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	const COLORES_ESTADO = {
		BORRADOR: '#22d3ee',
		ENVIADA: '#f59e0b',
		APROBADA: '#16a34a',
		RECHAZADA: '#e11d2e',
		FACTURADA: '#a8a29e',
		PAGADA: '#525252'
	};

	onMount(() => {
		let barChart;
		let doughnutChart;
		let cancelled = false;

		(async () => {
			const { Chart, registerables } = await import('chart.js');
			if (cancelled || !barCanvas || !doughnutCanvas) return;

			Chart.register(...registerables);

			barChart = new Chart(barCanvas, {
				type: 'bar',
				data: {
					labels: ingresosPorMes.map((m) => m.label),
					datasets: [
						{
							label: 'Cobrado',
							data: ingresosPorMes.map((m) => m.total),
							backgroundColor: 'rgba(225, 29, 46, 0.85)',
							borderColor: '#e11d2e',
							borderWidth: 1,
							borderRadius: 4
						}
					]
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					plugins: {
						legend: { display: false },
						tooltip: {
							callbacks: {
								label: (ctx) => money(Number(ctx.raw ?? 0))
							}
						}
					},
					scales: {
						y: {
							beginAtZero: true,
							ticks: {
								callback: (v) => money(Number(v))
							}
						}
					}
				}
			});

			doughnutChart = new Chart(doughnutCanvas, {
				type: 'doughnut',
				data: {
					labels: cotsPorEstado.map((e) => e.estado),
					datasets: [
						{
							data: cotsPorEstado.map((e) => e.count),
							backgroundColor: cotsPorEstado.map(
								(e) =>
									COLORES_ESTADO[/** @type {keyof typeof COLORES_ESTADO} */ (e.estado)] ??
									'#cbd5e1'
							),
							borderWidth: 2,
							borderColor: '#ffffff'
						}
					]
				},
				options: {
					responsive: true,
					maintainAspectRatio: false,
					plugins: {
						legend: { position: 'bottom' }
					}
				}
			});
		})();

		return () => {
			cancelled = true;
			barChart?.destroy();
			doughnutChart?.destroy();
		};
	});
</script>

<div class="contents">
	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-lg font-semibold text-slate-900">Ingresos cobrados (últimos 6 meses)</h2>
		<div class="h-64">
			<canvas bind:this={barCanvas}></canvas>
		</div>
	</section>

	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-lg font-semibold text-slate-900">Cotizaciones por estado</h2>
		<div class="mx-auto h-64 max-w-sm">
			<canvas bind:this={doughnutCanvas}></canvas>
		</div>
	</section>
</div>

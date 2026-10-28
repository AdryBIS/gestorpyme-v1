<script>
	import { Bar, Doughnut } from 'svelte-chartjs';
	import {
		Chart as ChartJS,
		Title,
		Tooltip,
		Legend,
		BarElement,
		ArcElement,
		CategoryScale,
		LinearScale
	} from 'chart.js';

	ChartJS.register(Title, Tooltip, Legend, BarElement, ArcElement, CategoryScale, LinearScale);

	/**
	 * @typedef {{ label: string, total: number }} MesIngreso
	 * @typedef {{ estado: string, count: number }} EstadoCount
	 */

	/** @type {{ ingresosPorMes: MesIngreso[], cotsPorEstado: EstadoCount[] }} */
	let { ingresosPorMes, cotsPorEstado } = $props();

	/** @param {number} n */
	function money(n) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0);
	}

	const COLORES_ESTADO = {
		BORRADOR: '#94a3b8',
		ENVIADA: '#f59e0b',
		APROBADA: '#22c55e',
		RECHAZADA: '#ef4444',
		FACTURADA: '#a855f7',
		PAGADA: '#14b8a6'
	};

	const barData = $derived({
		labels: ingresosPorMes.map((m) => m.label),
		datasets: [
			{
				label: 'Cobrado',
				data: ingresosPorMes.map((m) => m.total),
				backgroundColor: 'rgba(79, 70, 229, 0.75)',
				borderColor: '#4F46E5',
				borderWidth: 1,
				borderRadius: 4
			}
		]
	});

	const doughnutData = $derived({
		labels: cotsPorEstado.map((e) => e.estado),
		datasets: [
			{
				data: cotsPorEstado.map((e) => e.count),
				backgroundColor: cotsPorEstado.map(
					(e) => COLORES_ESTADO[/** @type {keyof typeof COLORES_ESTADO} */ (e.estado)] ?? '#cbd5e1'
				),
				borderWidth: 2,
				borderColor: '#ffffff'
			}
		]
	});

	const barOptions = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: { display: false },
			tooltip: {
				callbacks: {
					/** @param {{ raw?: unknown }} ctx */
					label: (ctx) => money(Number(ctx.raw ?? 0))
				}
			}
		},
		scales: {
			y: {
				beginAtZero: true,
				ticks: {
					/** @param {string | number} v */
					callback: (v) => money(Number(v))
				}
			}
		}
	};

	const doughnutOptions = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: { position: 'bottom' }
		}
	};
</script>

<div class="contents">
	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-lg font-semibold text-slate-900">Ingresos cobrados (últimos 6 meses)</h2>
		<div class="h-64">
			<Bar data={barData} options={barOptions} />
		</div>
	</section>

	<section class="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-lg font-semibold text-slate-900">Cotizaciones por estado</h2>
		<div class="mx-auto h-64 max-w-sm">
			<Doughnut data={doughnutData} options={doughnutOptions} />
		</div>
	</section>
</div>

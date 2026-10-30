<script>
	import { SignUp } from 'svelte-clerk';
</script>

<div
	class="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-black p-4"
>
	<div
		class="pointer-events-none absolute inset-0 opacity-40"
		style="background:
			radial-gradient(ellipse at 20% 20%, rgba(225,29,46,0.35), transparent 50%),
			radial-gradient(ellipse at 80% 80%, rgba(34,211,238,0.2), transparent 45%);"
	></div>

	<div class="relative z-10 w-full max-w-md space-y-6">
		<div class="text-center">
			<img
				src="/logo-despacho.jpg"
				alt="Norte Macha"
				class="mx-auto h-28 w-28 rounded-xl object-cover ring-2 ring-brand-red/50"
			/>
			<h1 class="mt-4 text-2xl font-semibold tracking-wide text-white uppercase">
				Norte Macha
			</h1>
			<p class="mt-1 text-sm text-brand-cyan">Gestión de cotizaciones y cobranza</p>
		</div>
		<div
			class="overflow-hidden rounded-xl border border-white/10 bg-white shadow-2xl shadow-brand-red/10"
		>
			<SignUp
				forceRedirectUrl="/dashboard"
				fallbackRedirectUrl="/dashboard"
				signInUrl="/sign-in"
				signInForceRedirectUrl="/dashboard"
				signInFallbackRedirectUrl="/dashboard"
			/>
		</div>
	</div>
</div>

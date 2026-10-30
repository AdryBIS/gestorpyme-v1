<script>
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { ClerkProvider, SignOutButton } from 'svelte-clerk';

	let { children, data } = $props();
	const publishableKey = $derived(data.publishableKey);

	const navItems = [
		{ href: '/dashboard', label: 'Dashboard' },
		{ href: '/clientes', label: 'Clientes' },
		{ href: '/cotizaciones', label: 'Cotizaciones' },
		{ href: '/cobranza', label: 'Cobranza' },
		{ href: '/reportes/mes', label: 'Reportes' }
	];

	const isBareLayout = $derived(
		page.url.pathname.startsWith('/sign-in') ||
			page.url.pathname.startsWith('/sign-up') ||
			page.url.pathname.startsWith('/ver-cotizacion')
	);
	const displayName = $derived(
		data.user?.fullName ||
			[data.user?.firstName, data.user?.lastName].filter(Boolean).join(' ') ||
			data.user?.primaryEmailAddress?.emailAddress ||
			data.user?.emailAddresses?.[0]?.emailAddress ||
			'Usuario'
	);
	const photoUrl = $derived(data.user?.imageUrl || '');

	let menuAbierto = $state(false);

	$effect(() => {
		// Cierra el drawer al navegar
		page.url.pathname;
		menuAbierto = false;
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Norte Macha · Gestor</title>
</svelte:head>

<ClerkProvider {publishableKey}>
	{#if isBareLayout}
		{@render children()}
	{:else}
		<div class="flex min-h-screen bg-brand-cream text-brand-ink">
			{#if menuAbierto}
				<button
					type="button"
					class="fixed inset-0 z-40 bg-black/50 lg:hidden"
					aria-label="Cerrar menú"
					onclick={() => (menuAbierto = false)}
				></button>
			{/if}

			<aside
				class="fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col border-r border-white/10 bg-brand-black text-white transition-transform duration-200 lg:static lg:max-w-none lg:translate-x-0 {menuAbierto
					? 'translate-x-0'
					: '-translate-x-full lg:translate-x-0'}"
			>
				<div class="flex items-center justify-between border-b border-white/10 px-4 py-5">
					<div class="flex min-w-0 items-center gap-3">
						<img
							src="/logo-despacho.jpg"
							alt="Norte Macha"
							class="h-12 w-12 shrink-0 rounded-md object-cover ring-1 ring-brand-red/60"
						/>
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold tracking-wide uppercase">
								Norte Macha
							</p>
							<p class="truncate text-xs text-brand-cyan">Salsa Macha · Gestión</p>
						</div>
					</div>
					<button
						type="button"
						class="rounded p-1 text-white/70 hover:bg-white/10 lg:hidden"
						aria-label="Cerrar menú"
						onclick={() => (menuAbierto = false)}
					>
						✕
					</button>
				</div>
				<nav class="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
					{#each navItems as item}
						<a
							href={item.href}
							class="rounded-md px-3 py-2.5 text-sm transition {page.url.pathname.startsWith(
								item.href
							)
								? 'bg-brand-red text-white shadow-sm shadow-brand-red/30'
								: 'text-white/70 hover:bg-white/5 hover:text-white'}"
						>
							{item.label}
						</a>
					{/each}
				</nav>
				<div class="border-t border-white/10 px-4 py-3 text-[11px] text-white/40">
					Artesanal · Chihuahua
				</div>
			</aside>

			<div class="flex min-w-0 flex-1 flex-col">
				<header
					class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-brand-stone bg-white/95 px-3 py-3 backdrop-blur sm:px-6"
				>
					<div class="flex min-w-0 items-center gap-2 sm:gap-3">
						<button
							type="button"
							class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-brand-stone text-brand-ink hover:bg-brand-cream lg:hidden"
							aria-label="Abrir menú"
							onclick={() => (menuAbierto = true)}
						>
							☰
						</button>
						{#if photoUrl}
							<img
								src={photoUrl}
								alt="Foto de {displayName}"
								class="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-brand-red/30"
							/>
						{:else}
							<div
								class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-red text-sm font-medium text-white"
							>
								{displayName.slice(0, 1).toUpperCase()}
							</div>
						{/if}
						<div class="min-w-0">
							<p class="truncate text-sm font-medium">{displayName}</p>
							<p class="hidden text-xs text-brand-muted sm:block">Sesión activa</p>
						</div>
					</div>

					<SignOutButton redirectUrl="/sign-in" asChild={true}>
						{#snippet children({ signOut })}
							<button type="button" onclick={signOut} class="btn-brand-ghost shrink-0 text-xs sm:text-sm">
								Salir
							</button>
						{/snippet}
					</SignOutButton>
				</header>

				<main class="flex-1 overflow-x-auto p-3 sm:p-6">
					{@render children()}
				</main>
			</div>
		</div>
	{/if}
</ClerkProvider>

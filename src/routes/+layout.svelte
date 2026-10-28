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
			<aside
				class="flex w-64 flex-col border-r border-white/10 bg-brand-black text-white"
			>
				<div class="border-b border-white/10 px-4 py-5">
					<div class="flex items-center gap-3">
						<img
							src="/logo-despacho.jpg"
							alt="Norte Macha"
							class="h-12 w-12 rounded-md object-cover ring-1 ring-brand-red/60"
						/>
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold tracking-wide uppercase">
								Norte Macha
							</p>
							<p class="truncate text-xs text-brand-cyan">Salsa Macha · Gestión</p>
						</div>
					</div>
				</div>
				<nav class="flex flex-1 flex-col gap-1 p-3">
					{#each navItems as item}
						<a
							href={item.href}
							class="rounded-md px-3 py-2 text-sm transition {page.url.pathname.startsWith(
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
					class="flex items-center justify-between border-b border-brand-stone bg-white/90 px-6 py-3 backdrop-blur"
				>
					<div class="flex items-center gap-3">
						{#if photoUrl}
							<img
								src={photoUrl}
								alt="Foto de {displayName}"
								class="h-9 w-9 rounded-full object-cover ring-2 ring-brand-red/30"
							/>
						{:else}
							<div
								class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-red text-sm font-medium text-white"
							>
								{displayName.slice(0, 1).toUpperCase()}
							</div>
						{/if}
						<div>
							<p class="text-sm font-medium">{displayName}</p>
							<p class="text-xs text-brand-muted">Sesión activa</p>
						</div>
					</div>

					<SignOutButton redirectUrl="/sign-in" asChild={true}>
						{#snippet children({ signOut })}
							<button type="button" onclick={signOut} class="btn-brand-ghost">
								Cerrar sesión
							</button>
						{/snippet}
					</SignOutButton>
				</header>

				<main class="flex-1 p-6">
					{@render children()}
				</main>
			</div>
		</div>
	{/if}
</ClerkProvider>

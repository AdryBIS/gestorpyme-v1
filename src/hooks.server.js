import { sequence } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { withClerkHandler } from 'svelte-clerk/server';

/** Rutas públicas que no requieren sesión */
const PUBLIC_PATHS = ['/sign-in'];

const publishableKey = process.env.PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';
const secretKey = process.env.CLERK_SECRET_KEY ?? '';

// Log seguro (no imprime la key) para depurar en Render
console.log(
	`[clerk] PUBLIC_CLERK_PUBLISHABLE_KEY presente: ${Boolean(publishableKey)} (len=${publishableKey.length})`
);
console.log(`[clerk] CLERK_SECRET_KEY presente: ${Boolean(secretKey)} (len=${secretKey.length})`);

/**
 * Middleware: redirige a /sign-in si no hay sesión activa
 * (excepto rutas públicas).
 */
const protectPrivateRoutes = async ({ event, resolve }) => {
	const { pathname } = event.url;
	const isPublic = PUBLIC_PATHS.some(
		(path) => pathname === path || pathname.startsWith(`${path}/`)
	);

	const { userId } = event.locals.auth();

	if (!isPublic && !userId) {
		throw redirect(303, '/sign-in');
	}

	return resolve(event);
};

export const handle = sequence(
	withClerkHandler({
		publishableKey,
		secretKey
	}),
	protectPrivateRoutes
);

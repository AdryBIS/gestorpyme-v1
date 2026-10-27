import { sequence } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { withClerkHandler } from 'svelte-clerk/server';
import { env as publicEnv } from '$env/dynamic/public';
import { env as privateEnv } from '$env/dynamic/private';

/** Rutas públicas que no requieren sesión */
const PUBLIC_PATHS = ['/sign-in'];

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
		publishableKey: publicEnv.PUBLIC_CLERK_PUBLISHABLE_KEY,
		secretKey: privateEnv.CLERK_SECRET_KEY
	}),
	protectPrivateRoutes
);

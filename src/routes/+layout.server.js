import 'dotenv/config';
import { redirect } from '@sveltejs/kit';
import { createClerkClient } from '@clerk/backend';
import { buildClerkProps } from 'svelte-clerk/server';
import { env as publicEnv } from '$env/dynamic/public';
import { env as privateEnv } from '$env/dynamic/private';

export async function load({ locals, url }) {
	const auth = locals.auth();
	const userId = auth.userId;

	const publishableKey =
		publicEnv.PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.PUBLIC_CLERK_PUBLISHABLE_KEY || '';
	const secretKey = privateEnv.CLERK_SECRET_KEY || process.env.CLERK_SECRET_KEY || '';

	const isAuthPage =
		url.pathname === '/sign-in' ||
		url.pathname.startsWith('/sign-in/') ||
		url.pathname === '/sign-up' ||
		url.pathname.startsWith('/sign-up/') ||
		url.pathname.startsWith('/ver-cotizacion');

	if (!userId && !isAuthPage) {
		throw redirect(303, '/sign-in');
	}

	let user = null;
	if (userId && secretKey) {
		try {
			const clerk = createClerkClient({ secretKey });
			const clerkUser = await clerk.users.getUser(userId);
			user = JSON.parse(JSON.stringify(clerkUser));
		} catch (err) {
			console.error('[clerk] Error al obtener usuario:', err?.message ?? err);
		}
	}

	return {
		...buildClerkProps(auth),
		userId,
		user,
		publishableKey
	};
}

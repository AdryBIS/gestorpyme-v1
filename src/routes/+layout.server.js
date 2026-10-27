import { redirect } from '@sveltejs/kit';
import { createClerkClient } from '@clerk/backend';
import { buildClerkProps } from 'svelte-clerk/server';

const clerk = createClerkClient({
	secretKey: process.env.CLERK_SECRET_KEY
});

export async function load({ locals, url }) {
	const auth = locals.auth();
	const userId = auth.userId;

	const isSignIn = url.pathname === '/sign-in' || url.pathname.startsWith('/sign-in/');

	if (!userId && !isSignIn) {
		throw redirect(303, '/sign-in');
	}

	let user = null;
	if (userId) {
		try {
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
		publishableKey: process.env.PUBLIC_CLERK_PUBLISHABLE_KEY ?? ''
	};
}

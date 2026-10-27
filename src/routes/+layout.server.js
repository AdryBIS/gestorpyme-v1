import { redirect } from '@sveltejs/kit';
import { buildClerkProps, clerkClient } from 'svelte-clerk/server';

export async function load({ locals, url }) {
	const auth = locals.auth();
	const userId = auth.userId;

	const isSignIn = url.pathname === '/sign-in' || url.pathname.startsWith('/sign-in/');

	if (!userId && !isSignIn) {
		throw redirect(303, '/sign-in');
	}

	let user = null;
	if (userId) {
		const clerkUser = await clerkClient.users.getUser(userId);
		user = JSON.parse(JSON.stringify(clerkUser));
	}

	return {
		...buildClerkProps(auth),
		userId,
		user,
		publishableKey: process.env.PUBLIC_CLERK_PUBLISHABLE_KEY ?? ''
	};
}

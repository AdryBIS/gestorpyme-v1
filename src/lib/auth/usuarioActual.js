import { createClerkClient } from '@clerk/backend';

/**
 * Nombre legible del usuario Clerk autenticado (para historial).
 * @param {{ auth: () => { userId?: string | null } }} locals
 * @returns {Promise<string>}
 */
export async function nombreUsuarioActual(locals) {
	try {
		const { userId } = locals.auth();
		if (!userId) return 'Usuario sin sesión';

		const secretKey = process.env.CLERK_SECRET_KEY || '';
		if (!secretKey) return userId;

		const clerk = createClerkClient({ secretKey });
		const user = await clerk.users.getUser(userId);
		const nombre =
			[user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
			user.fullName ||
			user.username ||
			user.primaryEmailAddress?.emailAddress ||
			user.emailAddresses?.[0]?.emailAddress;

		return nombre || userId;
	} catch (err) {
		console.error('[auth] nombreUsuarioActual:', err?.message ?? err);
		return 'Usuario';
	}
}

/**
 * Une una nota de negocio con el autor.
 * @param {string | null | undefined} nota
 * @param {string} autor
 */
export function notaConAutor(nota, autor) {
	const base = (nota ?? '').trim();
	const firma = `Por: ${autor}`;
	return base ? `${base} · ${firma}` : firma;
}

import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

/** @type {PrismaClient} */
export const prisma =
	globalForPrisma.prisma ??
	new PrismaClient({
		// Con pooler de Supabase: 1 conexión por proceso evita saturar el límite
		datasources: {
			db: {
				url: process.env.DATABASE_URL
			}
		}
	});

globalForPrisma.prisma = prisma;

export default prisma;

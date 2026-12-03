import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const shared = globalThis as typeof globalThis & { trendsDb?: PrismaClient };

export function connectDatabase(url: string | undefined) {
  if (!url) throw new Error('A PostgreSQL connection URL is required');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, options: '-c timezone=UTC' }) });
}

export function database() {
  return shared.trendsDb ??= connectDatabase(process.env.DATABASE_URL);
}

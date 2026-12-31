import { PrismaClient } from '@prisma/client';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaUrl?: string;
};

function resolveDatasourceUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl?.trim()) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has('connection_limit')) {
      const limit = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD ? '2' : '10';
      parsed.searchParams.set('connection_limit', limit);
    }
    if (!parsed.searchParams.has('pool_timeout')) {
      parsed.searchParams.set('pool_timeout', '30');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const datasourceUrl = resolveDatasourceUrl(process.env.DATABASE_URL);
export const prisma =
  globalForPrisma.prisma && globalForPrisma.prismaUrl === datasourceUrl
    ? globalForPrisma.prisma
    : new PrismaClient({ datasourceUrl, log: ['error'] });

globalForPrisma.prismaUrl = datasourceUrl;
globalForPrisma.prisma = prisma;

import { PrismaClient } from '@prisma/client';
import { addDbTiming } from './request-context.util';
import { recordDbQuery } from '../monitoring/collectors/integration.collector';

const recordGuardViolation = (message: string) => {
  const guardState = globalThis as typeof globalThis & { __dbIsolationViolations?: string[] };
  guardState.__dbIsolationViolations?.push(message);
};

const basePrisma = new PrismaClient();

const instrumentedPrisma =
  typeof basePrisma.$extends === 'function'
    ? basePrisma.$extends({
        query: {
          $allModels: {
            async $allOperations({ model, operation, args, query }) {
              if (process.env.VITEST_BLOCK_REAL_DB === 'true') {
                const message = `[DB_ISOLATION_GUARD] Unmocked Prisma call: ${model}.${operation}()`;
                recordGuardViolation(message);
                throw new Error(message);
              }
              const startNs = process.hrtime.bigint();
              try {
                const result = await query(args);
                const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
                addDbTiming(durationMs);
                recordDbQuery({ model, operation, durationMs, ok: true });
                return result;
              } catch (error) {
                const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
                addDbTiming(durationMs);
                recordDbQuery({
                  model,
                  operation,
                  durationMs,
                  ok: false,
                  errorMessage: error instanceof Error ? error.message : String(error),
                });
                throw error;
              }
            },
          },
        },
      })
    : basePrisma;

if (process.env.VITEST_BLOCK_REAL_DB === 'true') {
  const rawPrisma = instrumentedPrisma as unknown as Record<string, unknown>;
  const guardedMethods = [
    '$connect',
    '$queryRaw',
    '$queryRawUnsafe',
    '$executeRaw',
    '$executeRawUnsafe',
    '$transaction',
  ];

  for (const method of guardedMethods) {
    Object.defineProperty(rawPrisma, method, {
      configurable: true,
      writable: true,
      value: () => {
        const message = `[DB_ISOLATION_GUARD] Unmocked Prisma call: prisma.${method}()`;
        recordGuardViolation(message);
        throw new Error(message);
      },
    });
  }
}

export const prisma = instrumentedPrisma as unknown as PrismaClient;
export default prisma;

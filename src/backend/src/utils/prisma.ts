import { PrismaClient } from '@prisma/client';
import { addDbTiming } from './request-context.util';
import { recordDbQuery } from '../monitoring/collectors/integration.collector';

const basePrisma = new PrismaClient();

const instrumentedPrisma =
  typeof basePrisma.$extends === 'function'
    ? basePrisma.$extends({
        query: {
          $allModels: {
            async $allOperations({ model, operation, args, query }) {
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

export const prisma = instrumentedPrisma as unknown as PrismaClient;
export default prisma;

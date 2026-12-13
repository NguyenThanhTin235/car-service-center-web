import cron from 'node-cron';
import logger from '../loggers/logger';
import { auditLogRepository } from '../repositories/audit-log.repository';

const DEFAULT_RETENTION_DAYS = 180;
const BATCH_SIZE = 5000;
const MAX_BATCHES_PER_RUN = 10;

export async function runAuditRetentionCleanup(): Promise<number> {
  const retentionDays = Math.max(
    30,
    Number(process.env.AUDIT_RETENTION_DAYS || DEFAULT_RETENTION_DAYS) || DEFAULT_RETENTION_DAYS
  );
  const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

  let totalDeleted = 0;
  for (let batch = 0; batch < MAX_BATCHES_PER_RUN; batch++) {
    const deleted = await auditLogRepository.deleteOlderThanBatch(cutoffDate, BATCH_SIZE);
    totalDeleted += deleted;
    if (deleted < BATCH_SIZE) {
      break;
    }
  }

  if (totalDeleted > 0) {
    logger.info('Audit retention cleanup completed', {
      retentionDays,
      cutoffDate: cutoffDate.toISOString(),
      deletedRows: totalDeleted,
    });
  }

  return totalDeleted;
}

export function startAuditRetentionJob(): void {
  // Run daily at 03:15 AM
  cron.schedule('15 3 * * *', () => {
    void runAuditRetentionCleanup().catch((error) => {
      logger.error('Audit retention cleanup failed', {
        error: error instanceof Error ? error.message : String(error),
      });
    });
  });

  logger.info('Audit Retention Job scheduled (daily at 03:15, 180-day policy)');
}

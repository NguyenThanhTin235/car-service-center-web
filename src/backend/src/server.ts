import http from 'http';
import app from './app';
import dotenv from 'dotenv';
import { connectRedis } from './utils/redis.util';
import { startAppointmentReminderJob } from './jobs/appointment-reminder.job';
import { startMaintenanceSchedulerJob } from './jobs/maintenance-scheduler.job';
import { startAuditRetentionJob } from './jobs/audit-retention.job';
import { startSyntheticMonitorJob } from './monitoring/jobs/synthetic-monitor.job';
import {
  startRuntimeCollector,
  recordUnhandledRejection,
  recordUncaughtException,
  recordAppError,
} from './monitoring/collectors/runtime.collector';
import logger from './loggers/logger';
import { initSocketServer } from './socket';
import { ensureRbacBootstrapped } from './rbac/rbac.bootstrap';

dotenv.config();

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    // Connect Redis
    await connectRedis();
  } catch (error) {
    logger.warn('Failed to connect to Redis, using in-memory fallback cache', {
      error: (error as Error).message,
    });
  }

  // Ensure RBAC roles, permissions & default grants exist before serving traffic
  try {
    await ensureRbacBootstrapped();
  } catch (error) {
    logger.error('Failed to bootstrap RBAC catalog on startup', {
      error: (error as Error).message,
    });
    throw error;
  }

  // Khởi động các Job chạy nền & Monitoring Collectors
  startRuntimeCollector();
  startAppointmentReminderJob();
  startMaintenanceSchedulerJob();
  startAuditRetentionJob();
  startSyntheticMonitorJob();

  process.on('unhandledRejection', (reason) => {
    recordUnhandledRejection();
    recordAppError({
      module: 'PROCESS',
      errorCode: 'UNHANDLED_REJECTION',
      message: reason instanceof Error ? reason.message : String(reason),
    });
  });

  process.on('uncaughtExceptionMonitor', (err) => {
    recordUncaughtException();
    recordAppError({
      module: 'PROCESS',
      errorCode: 'UNCAUGHT_EXCEPTION',
      message: err?.message || String(err),
    });
  });

  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(PORT, () => {
    logger.info(`Server is running on http://localhost:${PORT}`, { port: PORT });
  });
};

start().catch((err) => {
  logger.error('Failed to start server', { error: (err as Error).message, stack: (err as Error).stack });
  process.exit(1);
});

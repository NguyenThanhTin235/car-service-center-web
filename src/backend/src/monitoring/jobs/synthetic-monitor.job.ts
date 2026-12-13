import cron from 'node-cron';
import logger from '../../loggers/logger';
import { checkHealth } from '../../services/health.service';
import { notificationService } from '../../services/notification.service';
import { getCache, setCache } from '../../utils/redis.util';
import { getRuntimeSnapshot } from '../collectors/runtime.collector';
import { getApiPerformanceSnapshot } from '../collectors/http-metrics.collector';
import { getBusinessHealthSnapshot } from '../services/business-health.service';

export interface SyntheticCheckPoint {
  timestamp: string;
  overall: 'UP' | 'DEGRADED' | 'DOWN';
  database: 'up' | 'down';
  redis: 'up' | 'down' | 'degraded';
  latencyMs: number;
}

const MAX_SYNTHETIC_POINTS = 288; // 24h at 5-minute intervals
const ALERT_COOLDOWN_SECONDS = 1800; // 30 minutes
const syntheticHistory: SyntheticCheckPoint[] = [];

export async function runSyntheticCheckOnce(): Promise<SyntheticCheckPoint> {
  const start = Date.now();
  const health = await checkHealth();
  const latencyMs = Date.now() - start;

  const overall: SyntheticCheckPoint['overall'] =
    health.report.status === 'unhealthy'
      ? 'DOWN'
      : health.report.status === 'degraded'
        ? 'DEGRADED'
        : 'UP';

  const point: SyntheticCheckPoint = {
    timestamp: new Date().toISOString(),
    overall,
    database: health.report.checks.database,
    redis: health.report.checks.redis,
    latencyMs,
  };

  syntheticHistory.push(point);
  if (syntheticHistory.length > MAX_SYNTHETIC_POINTS) {
    syntheticHistory.shift();
  }

  return point;
}

async function sendAlertWithCooldown(ruleKey: string, title: string, message: string) {
  const cacheKey = `monitoring:alert_cooldown:${ruleKey}`;
  try {
    const active = await getCache(cacheKey);
    if (active) return;
    await setCache(cacheKey, '1', ALERT_COOLDOWN_SECONDS);
    await notificationService.sendInAppToRoles(['ADMIN'], {
      type: 'SYSTEM_ALERT',
      title,
      message,
      entityType: 'SYSTEM_MONITORING',
    });
  } catch (err) {
    logger.warn('Failed to dispatch monitoring alert', {
      ruleKey,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function evaluateInternalAlertRules(): Promise<void> {
  const runtime = getRuntimeSnapshot(15);
  if (runtime.memory.heapUsedPercent > 85) {
    await sendAlertWithCooldown(
      'HIGH_HEAP_MEMORY',
      'Cảnh báo bộ nhớ Backend vượt 85%',
      `Heap đang sử dụng ${runtime.memory.heapUsedMb}MB / ${runtime.memory.heapLimitMb}MB (${runtime.memory.heapUsedPercent}%).`
    );
  }

  if (runtime.eventLoop.p95Ms > 250) {
    await sendAlertWithCooldown(
      'HIGH_EVENT_LOOP_LAG',
      'Cảnh báo Event Loop bị trễ cao',
      `Event Loop P95 đạt ${runtime.eventLoop.p95Ms}ms (ngưỡng cảnh báo 250ms).`
    );
  }

  const apiPerf = getApiPerformanceSnapshot(15, 'errorRate');
  if (apiPerf.summary.totalRequests >= 20 && apiPerf.summary.errorRatePercent > 5) {
    await sendAlertWithCooldown(
      'HIGH_API_5XX_RATE',
      'Cảnh báo tỷ lệ lỗi API 5xx tăng cao',
      `Tỷ lệ lỗi 5xx trong 15 phút qua đạt ${apiPerf.summary.errorRatePercent}% (${apiPerf.summary.failedRequests}/${apiPerf.summary.totalRequests} requests).`
    );
  }

  try {
    const biz = await getBusinessHealthSnapshot();
    const mismatch = biz.groups
      .find((g) => g.key === 'QUOTATION_INVOICE')
      ?.metrics.find((m) => m.label.includes('Lệch đồng bộ'));
    if (mismatch && mismatch.count > 0) {
      await sendAlertWithCooldown(
        'INVOICE_WO_MISMATCH',
        'Phát hiện lệch trạng thái Hóa đơn & Work Order',
        `Có ${mismatch.count} hóa đơn đã PAID nhưng Work Order vẫn ở trạng thái BILLING_REQUESTED.`
      );
    }
  } catch {
    // Non-blocking
  }
}

export function getSyntheticAvailabilitySnapshot() {
  const total = syntheticHistory.length;
  const upCount = syntheticHistory.filter((p) => p.overall !== 'DOWN').length;
  const uptimePercent24h = total > 0 ? Math.round((upCount / total) * 10000) / 100 : 100;
  const latest = syntheticHistory[syntheticHistory.length - 1] || null;

  return {
    uptimePercent24h,
    sampleCount: total,
    latest,
    history: syntheticHistory.slice(-48), // Last 4 hours for compact chart
  };
}

export function startSyntheticMonitorJob(): void {
  if (process.env.NODE_ENV === 'test') return;

  void runSyntheticCheckOnce().catch(() => {});

  // Synthetic check every 5 minutes
  cron.schedule('*/5 * * * *', () => {
    void runSyntheticCheckOnce().catch((err) => {
      logger.warn('Synthetic monitor probe failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    });
  });

  // Alert evaluator every 60 seconds
  cron.schedule('* * * * *', () => {
    void evaluateInternalAlertRules().catch(() => {});
  });

  logger.info('Synthetic & Internal Alert Monitor Job scheduled');
}

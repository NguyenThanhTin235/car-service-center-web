import { AuditAction, AuditStatus } from '@prisma/client';
import prisma from '../utils/prisma';
import { getCache, setCache } from '../utils/redis.util';
import { checkHealth } from '../services/health.service';
import { auditLogService } from '../services/audit-log.service';
import { getRuntimeSnapshot } from './collectors/runtime.collector';
import {
  getApiPerformanceSnapshot,
  getSecuritySpikeSnapshot,
} from './collectors/http-metrics.collector';
import { getIntegrationsSnapshot } from './collectors/integration.collector';
import {
  awsMonitoringAdapter,
  WhitelistedLogGroupKey,
} from './aws/aws-monitoring.adapter';
import { ParsedLogLevel } from './aws/log-parser.util';
import { getBusinessHealthSnapshot } from './services/business-health.service';
import { getSyntheticAvailabilitySnapshot } from './jobs/synthetic-monitor.job';

const LOG_AUDIT_DEDUP_MS = 5 * 60_000;
const logAuditDedup = new Map<string, number>();

function shouldAuditLogQuery(key: string): boolean {
  const now = Date.now();
  const exp = logAuditDedup.get(key);
  if (exp && exp > now) return false;
  logAuditDedup.set(key, now + LOG_AUDIT_DEDUP_MS);
  return true;
}

async function withMonitoringCache<T>(
  cacheKey: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<{ payload: T; lastUpdatedAt: string; cacheTtlSeconds: number }> {
  if (process.env.NODE_ENV !== 'test') {
    try {
      const cached = await getCache(cacheKey);
      if (cached) {
        return JSON.parse(cached) as {
          payload: T;
          lastUpdatedAt: string;
          cacheTtlSeconds: number;
        };
      }
    } catch {
      // Fall back to fresh loader
    }
  }

  const payload = await loader();
  const wrapped = {
    payload,
    lastUpdatedAt: new Date().toISOString(),
    cacheTtlSeconds: ttlSeconds,
  };

  if (process.env.NODE_ENV !== 'test') {
    await setCache(cacheKey, JSON.stringify(wrapped), ttlSeconds).catch(() => {});
  }

  return wrapped;
}

export class MonitoringService {
  async getOverview() {
    const cached = await withMonitoringCache('monitoring:overview', 30, async () => {
      const [
        healthRes,
        infraRes,
        alarmsRes,
        budgetRes,
        integrationsRes,
        businessRes,
        securityRes,
      ] = await Promise.allSettled([
        checkHealth(),
        awsMonitoringAdapter.getInfraMetrics('1h'),
        awsMonitoringAdapter.getAlarmsAndHistory(),
        awsMonitoringAdapter.getMonthlyBudget(),
        getIntegrationsSnapshot(),
        getBusinessHealthSnapshot(),
        this.getSecurityAndAvailabilityRaw(),
      ]);

      const runtime = getRuntimeSnapshot(15);
      const apiPerf = getApiPerformanceSnapshot(60, 'p95');
      const health = healthRes.status === 'fulfilled' ? healthRes.value.report : null;
      const infra = infraRes.status === 'fulfilled' ? infraRes.value : null;
      const alarms = alarmsRes.status === 'fulfilled' ? alarmsRes.value : null;
      const budget = budgetRes.status === 'fulfilled' ? budgetRes.value : null;
      const integrations =
        integrationsRes.status === 'fulfilled' ? integrationsRes.value : null;
      const business = businessRes.status === 'fulfilled' ? businessRes.value : null;
      const security = securityRes.status === 'fulfilled' ? securityRes.value : null;

      const activeAwsAlarms =
        alarms?.data?.alarms?.filter((a) => a.stateValue === 'ALARM') || [];

      const overallStatus =
        health?.status === 'unhealthy' ||
        activeAwsAlarms.length > 0 ||
        business?.overallStatus === 'CRITICAL'
          ? 'CRITICAL'
          : health?.status === 'degraded' ||
              business?.overallStatus === 'WARNING' ||
              apiPerf.summary.errorRatePercent > 5
            ? 'WARNING'
            : 'HEALTHY';

      return {
        overallStatus,
        health,
        runtime: {
          uptimeSeconds: runtime.uptimeSeconds,
          heapUsedMb: runtime.memory.heapUsedMb,
          heapLimitMb: runtime.memory.heapLimitMb,
          heapUsedPercent: runtime.memory.heapUsedPercent,
          eventLoopP95Ms: runtime.eventLoop.p95Ms,
          totalAppErrors: runtime.errors.totalAppErrors,
        },
        api: apiPerf.summary,
        infrastructure: {
          sourceStatus: infra?.sourceStatus || 'DEGRADED',
          reason: infra?.reason || null,
          sharedHostNotice: infra?.sharedHostNotice || 'Staging & Production dùng chung 1 EC2 và 1 RDS',
          ec2CpuPercent: infra?.data?.ec2?.cpuUtilization?.current ?? null,
          ec2RamPercent: infra?.data?.ec2?.memoryUsedPercent?.current ?? null,
          ec2DiskPercent: infra?.data?.ec2?.diskUsedPercent?.current ?? null,
          rdsCpuPercent: infra?.data?.rds?.cpuUtilization?.current ?? null,
          rdsConnections: infra?.data?.rds?.databaseConnections?.current ?? null,
        },
        alarms: {
          sourceStatus: alarms?.sourceStatus || 'DEGRADED',
          totalAlarms: alarms?.data?.alarms?.length || 0,
          activeAlarmCount: activeAwsAlarms.length,
          activeAlarms: activeAwsAlarms,
        },
        budget: {
          sourceStatus: budget?.sourceStatus || 'DEGRADED',
          limitUsd: budget?.data?.limitUsd ?? 45,
          actualUsd: budget?.data?.actualUsd ?? null,
          forecastedUsd: budget?.data?.forecastedUsd ?? null,
          usedPercent: budget?.data?.usedPercent ?? null,
          alertState: budget?.data?.alertState ?? 'UNKNOWN',
        },
        integrations: integrations
          ? {
              databaseConnected: integrations.database.connected,
              avgQueryMs: integrations.database.avgQueryMs,
              redisStatus: integrations.externalServices.redis.status,
              socketClients: integrations.externalServices.socketio.connectedClients,
              aiProvider: integrations.externalServices.ai.provider,
              aiStatus: integrations.externalServices.ai.status,
              storageProvider: integrations.externalServices.storage.provider,
            }
          : null,
        business: business
          ? {
              overallStatus: business.overallStatus,
              criticalCount: business.criticalCount,
              warningCount: business.warningCount,
            }
          : null,
        security: security
          ? {
              loginFailed24h: security.auditSummary24h.loginFailed24h,
              accessDenied24h: security.auditSummary24h.accessDenied24h,
              uptimePercent24h: security.availability.uptimePercent24h,
            }
          : null,
      };
    });

    return {
      ...cached.payload,
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }

  async getInfraMetrics(range: '1h' | '6h' | '24h' | '7d' = '1h') {
    const ttl = range === '1h' || range === '6h' ? 60 : 300;
    const cached = await withMonitoringCache(`monitoring:infra:metrics:${range}`, ttl, () =>
      awsMonitoringAdapter.getInfraMetrics(range)
    );
    return {
      ...cached.payload,
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }

  async queryInfraLogs(params: {
    group: WhitelistedLogGroupKey;
    stream?: string;
    keyword?: string;
    level?: ParsedLogLevel;
    fromDate?: Date;
    toDate?: Date;
    nextToken?: string;
    limit?: number;
    actorId?: number;
  }) {
    if (params.fromDate && params.toDate) {
      const diffHours =
        (params.toDate.getTime() - params.fromDate.getTime()) / (1000 * 60 * 60);
      if (diffHours < 0 || diffHours > 24) {
        throw Object.assign(new Error('Khoảng thời gian truy vấn log tối đa 24 giờ mỗi lần.'), {
          statusCode: 400,
          code: 'INVALID_LOG_DATE_RANGE',
        });
      }
    }

    if (params.keyword && params.actorId) {
      const dedupKey = `${params.actorId}:${params.group}:${params.keyword}`;
      if (shouldAuditLogQuery(dedupKey)) {
        void auditLogService.recordSafe({
          userId: params.actorId,
          module: 'SYSTEM_CONFIG',
          action: AuditAction.EXPORT,
          entityType: 'CLOUDWATCH_LOGS',
          entityKey: params.group,
          status: AuditStatus.SUCCESS,
          summary: `Tra cứu CloudWatch Logs (${params.group}) với từ khóa "${params.keyword}"`,
        });
      }
    }

    const res = await awsMonitoringAdapter.queryLogs({
      groupKey: params.group,
      streamName: params.stream || undefined,
      keyword: params.keyword || undefined,
      level: params.level || undefined,
      fromDate: params.fromDate,
      toDate: params.toDate,
      nextToken: params.nextToken || undefined,
      limit: params.limit,
    });

    return {
      ...res,
      lastUpdatedAt: new Date().toISOString(),
      cacheTtlSeconds: 0,
    };
  }

  async getInfraCost() {
    const cached = await withMonitoringCache('monitoring:infra:cost', 1800, () =>
      awsMonitoringAdapter.getMonthlyBudget()
    );
    return {
      ...cached.payload,
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }

  async getApplicationHealth(windowMinutes: 15 | 60 = 15) {
    const [health, runtime] = await Promise.all([
      checkHealth(),
      Promise.resolve(getRuntimeSnapshot(windowMinutes)),
    ]);

    return {
      health: health.report,
      runtime,
      lastUpdatedAt: new Date().toISOString(),
      cacheTtlSeconds: 15,
    };
  }

  async getApiPerformance(
    windowMinutes: 15 | 60 = 60,
    sortBy: 'p95' | 'errorRate' | 'count' = 'p95'
  ) {
    const data = getApiPerformanceSnapshot(windowMinutes, sortBy);
    return {
      ...data,
      lastUpdatedAt: new Date().toISOString(),
      cacheTtlSeconds: 15,
    };
  }

  async getIntegrations() {
    const cached = await withMonitoringCache('monitoring:integrations', 30, () =>
      getIntegrationsSnapshot()
    );
    return {
      ...cached.payload,
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }

  async getBusinessHealth() {
    const cached = await withMonitoringCache('monitoring:business', 60, () =>
      getBusinessHealthSnapshot()
    );
    return {
      ...cached.payload,
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }

  private async getSecurityAndAvailabilityRaw() {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [loginFailed24h, accessDenied24h, spikes, availability, health] = await Promise.all([
      prisma.auditLog.count({
        where: { action: AuditAction.LOGIN_FAILED, created_at: { gte: last24h } },
      }),
      prisma.auditLog.count({
        where: { action: AuditAction.ACCESS_DENIED, created_at: { gte: last24h } },
      }),
      Promise.resolve(getSecuritySpikeSnapshot()),
      Promise.resolve(getSyntheticAvailabilitySnapshot()),
      checkHealth(),
    ]);

    return {
      auditSummary24h: {
        loginFailed24h,
        accessDenied24h,
      },
      spikes,
      availability,
      componentAvailability: {
        backendApi: 'UP',
        database: health.report.checks.database.toUpperCase(),
        redis: health.report.checks.redis.toUpperCase(),
        aiService:
          process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY ? 'UP' : 'DEGRADED',
        sepay: process.env.SEPAY_SECRET_KEY ? 'UP' : 'DEGRADED',
        email:
          process.env.GMAIL_USER || process.env.EMAIL_HOST || process.env.AWS_SES_FROM_EMAIL
            ? 'UP'
            : 'DEGRADED',
        storage:
          process.env.CLOUDINARY_CLOUD_NAME || process.env.AWS_S3_BUCKET ? 'UP' : 'DEGRADED',
      },
    };
  }

  async getSecurityAndAvailability() {
    const cached = await withMonitoringCache('monitoring:security', 30, () =>
      this.getSecurityAndAvailabilityRaw()
    );
    return {
      ...cached.payload,
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }

  async getAlerts(statusFilter: 'ALL' | 'ALARM' | 'OK' = 'ALL') {
    const cached = await withMonitoringCache('monitoring:alerts', 60, async () => {
      const [awsAlarms, internalAlerts] = await Promise.all([
        awsMonitoringAdapter.getAlarmsAndHistory(),
        prisma.notification.findMany({
          where: { notification_type: 'SYSTEM_ALERT' },
          select: {
            id: true,
            title: true,
            message: true,
            entity_type: true,
            is_read: true,
            created_at: true,
          },
          orderBy: { created_at: 'desc' },
          take: 20,
        }),
      ]);

      return { awsAlarms, internalAlerts };
    });

    const allAlarms = cached.payload.awsAlarms.data?.alarms || [];
    const filteredAlarms =
      statusFilter === 'ALL'
        ? allAlarms
        : allAlarms.filter((a) => a.stateValue === statusFilter);

    return {
      awsAlarms: {
        sourceStatus: cached.payload.awsAlarms.sourceStatus,
        reason: cached.payload.awsAlarms.reason,
        snsTopic: 'car-service-alerts',
        alarms: filteredAlarms,
        history: cached.payload.awsAlarms.data?.history || [],
      },
      internalAlerts: cached.payload.internalAlerts.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        entityType: n.entity_type,
        isRead: n.is_read,
        createdAt: n.created_at,
      })),
      lastUpdatedAt: cached.lastUpdatedAt,
      cacheTtlSeconds: cached.cacheTtlSeconds,
    };
  }
}

export const monitoringService = new MonitoringService();

import prisma from '../../utils/prisma';
import redisClient from '../../utils/redis.util';
import { getIO } from '../../socket';
import { getAiMetricsSnapshot } from '../../utils/ai-telemetry.util';
import { addExternalTiming } from '../../utils/request-context.util';

export type ExternalServiceKey = 'email' | 'storage' | 'sepay' | 'socketio';

interface ServiceCounter {
  successCount: number;
  failureCount: number;
  totalLatencyMs: number;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastError: string | null;
}

export interface SlowSqlSample {
  model: string;
  operation: string;
  durationMs: number;
  timestamp: string;
}

const MAX_DB_LATENCIES = 200;
const MAX_SLOW_SQL = 20;
const SLOW_QUERY_THRESHOLD_MS = 300;

let totalQueries = 0;
let slowQueriesCount = 0;
let failedQueriesCount = 0;
const dbLatencies: number[] = [];
const slowSqlSamples: SlowSqlSample[] = [];
let lastDbError: string | null = null;
let lastDbErrorAt: string | null = null;

const serviceCounters: Record<ExternalServiceKey, ServiceCounter> = {
  email: {
    successCount: 0,
    failureCount: 0,
    totalLatencyMs: 0,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastError: null,
  },
  storage: {
    successCount: 0,
    failureCount: 0,
    totalLatencyMs: 0,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastError: null,
  },
  sepay: {
    successCount: 0,
    failureCount: 0,
    totalLatencyMs: 0,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastError: null,
  },
  socketio: {
    successCount: 0,
    failureCount: 0,
    totalLatencyMs: 0,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastError: null,
  },
};

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx] * 10) / 10;
}

export function recordDbQuery(params: {
  model: string;
  operation: string;
  durationMs: number;
  ok: boolean;
  errorMessage?: string;
}): void {
  const dur = Math.max(0, Math.round(params.durationMs * 10) / 10);
  totalQueries += 1;
  dbLatencies.push(dur);
  if (dbLatencies.length > MAX_DB_LATENCIES) {
    dbLatencies.shift();
  }

  if (!params.ok) {
    failedQueriesCount += 1;
    lastDbError = (params.errorMessage || 'Query failed').slice(0, 200);
    lastDbErrorAt = new Date().toISOString();
  }

  if (dur >= SLOW_QUERY_THRESHOLD_MS) {
    slowQueriesCount += 1;
    slowSqlSamples.unshift({
      model: params.model || 'Raw',
      operation: params.operation || 'query',
      durationMs: dur,
      timestamp: new Date().toISOString(),
    });
    if (slowSqlSamples.length > MAX_SLOW_SQL) {
      slowSqlSamples.pop();
    }
  }
}

export function recordExternalCall(
  service: ExternalServiceKey,
  ok: boolean,
  latencyMs: number,
  error?: string
): void {
  const counter = serviceCounters[service];
  if (!counter) return;
  const dur = Math.max(0, Math.round(latencyMs * 10) / 10);
  addExternalTiming(dur);

  const nowIso = new Date().toISOString();
  if (ok) {
    counter.successCount += 1;
    counter.totalLatencyMs += dur;
    counter.lastSuccessAt = nowIso;
  } else {
    counter.failureCount += 1;
    counter.lastFailureAt = nowIso;
    counter.lastError = error ? error.slice(0, 200) : 'Unknown error';
  }
}

async function getMysqlPoolStats(): Promise<{
  connected: boolean;
  threadsConnected: number | null;
  maxUsedConnections: number | null;
  probeLatencyMs: number | null;
}> {
  const start = Date.now();
  try {
    const rows = await prisma.$queryRaw<Array<{ Variable_name: string; Value: string }>>`
      SHOW STATUS WHERE Variable_name IN ('Threads_connected', 'Max_used_connections')
    `;
    const probeLatencyMs = Date.now() - start;
    const map = new Map(rows.map((r) => [r.Variable_name, Number(r.Value)]));
    return {
      connected: true,
      threadsConnected: map.get('Threads_connected') ?? null,
      maxUsedConnections: map.get('Max_used_connections') ?? null,
      probeLatencyMs,
    };
  } catch {
    return {
      connected: false,
      threadsConnected: null,
      maxUsedConnections: null,
      probeLatencyMs: null,
    };
  }
}

async function getRedisProbe() {
  const status = redisClient?.status || 'unknown';
  if (status !== 'ready') {
    return {
      status: 'degraded' as const,
      mode: 'in-memory-fallback',
      latencyMs: null as number | null,
    };
  }
  const start = Date.now();
  try {
    const pong = await redisClient.ping();
    return {
      status: pong === 'PONG' ? ('up' as const) : ('degraded' as const),
      mode: 'redis',
      latencyMs: Date.now() - start,
    };
  } catch {
    return {
      status: 'degraded' as const,
      mode: 'in-memory-fallback',
      latencyMs: null,
    };
  }
}

function summarizeCounter(counter: ServiceCounter) {
  const total = counter.successCount + counter.failureCount;
  const avgLatencyMs =
    counter.successCount > 0 ? Math.round((counter.totalLatencyMs / counter.successCount) * 10) / 10 : 0;
  const failureRatePercent = total > 0 ? Math.round((counter.failureCount / total) * 1000) / 10 : 0;
  return {
    totalCalls: total,
    successCount: counter.successCount,
    failureCount: counter.failureCount,
    failureRatePercent,
    avgLatencyMs,
    lastSuccessAt: counter.lastSuccessAt,
    lastFailureAt: counter.lastFailureAt,
    lastError: counter.lastError,
  };
}

export async function getIntegrationsSnapshot() {
  const [mysqlStats, redisStats] = await Promise.all([getMysqlPoolStats(), getRedisProbe()]);
  const sortedLatencies = [...dbLatencies].sort((a, b) => a - b);
  const avgQueryMs =
    sortedLatencies.length > 0
      ? Math.round((sortedLatencies.reduce((s, v) => s + v, 0) / sortedLatencies.length) * 10) / 10
      : 0;

  const io = getIO();
  const socketConnectedClients = io?.engine?.clientsCount ?? 0;

  const storageProvider =
    process.env.STORAGE_PROVIDER === 's3' && process.env.AWS_S3_BUCKET ? 'AWS_S3' : 'CLOUDINARY';

  const aiSnapshot = getAiMetricsSnapshot();

  return {
    database: {
      connected: mysqlStats.connected,
      threadsConnected: mysqlStats.threadsConnected,
      maxUsedConnections: mysqlStats.maxUsedConnections,
      probeLatencyMs: mysqlStats.probeLatencyMs,
      totalQueries,
      slowQueriesCount,
      failedQueriesCount,
      avgQueryMs,
      p95QueryMs: percentile(sortedLatencies, 95),
      lastError: lastDbError,
      lastErrorAt: lastDbErrorAt,
      slowQueries: slowSqlSamples.slice(0, 15),
    },
    externalServices: {
      redis: redisStats,
      socketio: {
        status: io ? ('up' as const) : ('down' as const),
        connectedClients: socketConnectedClients,
        ...summarizeCounter(serviceCounters.socketio),
      },
      ai: {
        provider: 'GOOGLE_GEMINI',
        status: process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY ? ('up' as const) : ('degraded' as const),
        ...aiSnapshot,
      },
      sepay: {
        status: process.env.SEPAY_SECRET_KEY ? ('up' as const) : ('degraded' as const),
        ...summarizeCounter(serviceCounters.sepay),
      },
      email: {
        provider: process.env.EMAIL_HOST || (process.env.GMAIL_USER ? 'GMAIL_SMTP' : 'SES'),
        status:
          process.env.GMAIL_USER || process.env.EMAIL_HOST || process.env.AWS_SES_FROM_EMAIL
            ? ('up' as const)
            : ('degraded' as const),
        ...summarizeCounter(serviceCounters.email),
      },
      storage: {
        provider: storageProvider,
        status:
          storageProvider === 'AWS_S3' || process.env.CLOUDINARY_CLOUD_NAME
            ? ('up' as const)
            : ('degraded' as const),
        ...summarizeCounter(serviceCounters.storage),
      },
    },
  };
}

import { Request } from 'express';

export type EndpointCategory = 'STANDARD' | 'AI_HEAVY';

interface MinuteBucket {
  minuteKey: number; // Math.floor(ts / 60000)
  total: number;
  s2xx: number;
  s3xx: number;
  s4xx: number;
  s5xx: number;
  timeouts: number;
  status401: number;
  status403: number;
  latenciesMs: number[];
}

interface EndpointStats {
  key: string; // e.g. "GET /api/work-orders/:id"
  method: string;
  route: string;
  category: EndpointCategory;
  count: number;
  errorCount: number; // 5xx + timeout
  clientErrorCount: number; // 4xx
  latenciesMs: number[];
  lastSeenAt: string;
}

export interface SlowRequestSample {
  requestId: string;
  method: string;
  route: string;
  category: EndpointCategory;
  statusCode: number;
  totalMs: number;
  dbMs: number;
  externalMs: number;
  appMs: number;
  dbQueryCount: number;
  timestamp: string;
}

const MAX_BUCKETS = 60;
const MAX_LATENCIES_PER_BUCKET = 250;
const MAX_ENDPOINT_ENTRIES = 300;
const MAX_ENDPOINT_LATENCIES = 200;
const MAX_SLOW_SAMPLES = 50;
const MAX_IP_TRACKED = 500;

export const STANDARD_SLOW_THRESHOLD_MS = 1000;
export const AI_HEAVY_SLOW_THRESHOLD_MS = 8000;

const buckets = new Map<number, MinuteBucket>();
const endpoints = new Map<string, EndpointStats>();
const slowSamples: SlowRequestSample[] = [];
const securityIpMap = new Map<string, { count401: number; count403: number; count429: number; lastSeenAt: string }>();

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx] * 10) / 10;
}

export function classifyEndpoint(route: string): EndpointCategory {
  const lower = route.toLowerCase();
  if (
    lower.includes('/ai-chat') ||
    lower.includes('/ai-') ||
    lower.includes('/pdf') ||
    lower.includes('/export')
  ) {
    return 'AI_HEAVY';
  }
  return 'STANDARD';
}

export function normalizeRoutePattern(req: Request): string {
  const baseUrl = req.baseUrl || '';
  const routePath = req.route?.path;
  if (routePath !== undefined) {
    const pathStr = typeof routePath === 'string' ? routePath : String(routePath);
    const combined = `${baseUrl}${pathStr === '/' ? '' : pathStr}` || '/';
    return combined;
  }
  const rawPath = req.path || '/';
  if (rawPath === '/' || rawPath === '/health' || rawPath === '/health/live' || rawPath === '/health/ready') {
    return rawPath;
  }
  return 'UNMATCHED_ROUTE';
}

function getOrCreateBucket(minuteKey: number): MinuteBucket {
  let b = buckets.get(minuteKey);
  if (!b) {
    b = {
      minuteKey,
      total: 0,
      s2xx: 0,
      s3xx: 0,
      s4xx: 0,
      s5xx: 0,
      timeouts: 0,
      status401: 0,
      status403: 0,
      latenciesMs: [],
    };
    buckets.set(minuteKey, b);
    if (buckets.size > MAX_BUCKETS) {
      const oldestKey = Math.min(...buckets.keys());
      buckets.delete(oldestKey);
    }
  }
  return b;
}

export function recordHttpMetric(params: {
  method: string;
  route: string;
  statusCode: number;
  durationMs: number;
  timedOut?: boolean;
  dbMs?: number;
  externalMs?: number;
  dbQueryCount?: number;
  requestId?: string;
  ipAddress?: string;
}): void {
  const now = Date.now();
  const minuteKey = Math.floor(now / 60_000);
  const bucket = getOrCreateBucket(minuteKey);
  const dur = Math.max(0, Math.round(params.durationMs * 10) / 10);

  bucket.total += 1;
  if (params.timedOut) bucket.timeouts += 1;
  if (params.statusCode >= 500) bucket.s5xx += 1;
  else if (params.statusCode >= 400) bucket.s4xx += 1;
  else if (params.statusCode >= 300) bucket.s3xx += 1;
  else if (params.statusCode >= 200) bucket.s2xx += 1;

  if (params.statusCode === 401) bucket.status401 += 1;
  if (params.statusCode === 403) bucket.status403 += 1;

  if (bucket.latenciesMs.length < MAX_LATENCIES_PER_BUCKET) {
    bucket.latenciesMs.push(dur);
  } else {
    const replaceIdx = Math.floor(Math.random() * MAX_LATENCIES_PER_BUCKET);
    bucket.latenciesMs[replaceIdx] = dur;
  }

  // Endpoint stats
  const method = params.method.toUpperCase();
  const epKey = `${method} ${params.route}`;
  const category = classifyEndpoint(params.route);
  let ep = endpoints.get(epKey);
  if (!ep) {
    if (endpoints.size >= MAX_ENDPOINT_ENTRIES) {
      const firstKey = endpoints.keys().next().value;
      if (firstKey) endpoints.delete(firstKey);
    }
    ep = {
      key: epKey,
      method,
      route: params.route,
      category,
      count: 0,
      errorCount: 0,
      clientErrorCount: 0,
      latenciesMs: [],
      lastSeenAt: new Date(now).toISOString(),
    };
    endpoints.set(epKey, ep);
  }

  ep.count += 1;
  ep.lastSeenAt = new Date(now).toISOString();
  if (params.statusCode >= 500 || params.timedOut) ep.errorCount += 1;
  else if (params.statusCode >= 400) ep.clientErrorCount += 1;

  ep.latenciesMs.push(dur);
  if (ep.latenciesMs.length > MAX_ENDPOINT_LATENCIES) {
    ep.latenciesMs.shift();
  }

  // Slow request tracking
  const slowLimit =
    category === 'AI_HEAVY' ? AI_HEAVY_SLOW_THRESHOLD_MS : STANDARD_SLOW_THRESHOLD_MS;
  if (dur >= slowLimit) {
    const dbMs = Math.round((params.dbMs ?? 0) * 10) / 10;
    const externalMs = Math.round((params.externalMs ?? 0) * 10) / 10;
    const appMs = Math.max(0, Math.round((dur - dbMs - externalMs) * 10) / 10);

    slowSamples.unshift({
      requestId: params.requestId || 'unknown',
      method,
      route: params.route,
      category,
      statusCode: params.statusCode,
      totalMs: dur,
      dbMs,
      externalMs,
      appMs,
      dbQueryCount: params.dbQueryCount ?? 0,
      timestamp: new Date(now).toISOString(),
    });
    if (slowSamples.length > MAX_SLOW_SAMPLES) {
      slowSamples.pop();
    }
  }

  // Security IP tracking for 401/403/429
  if (
    params.ipAddress &&
    (params.statusCode === 401 || params.statusCode === 403 || params.statusCode === 429)
  ) {
    if (securityIpMap.size >= MAX_IP_TRACKED && !securityIpMap.has(params.ipAddress)) {
      const oldestIp = securityIpMap.keys().next().value;
      if (oldestIp) securityIpMap.delete(oldestIp);
    }
    const existing = securityIpMap.get(params.ipAddress) || {
      count401: 0,
      count403: 0,
      count429: 0,
      lastSeenAt: new Date(now).toISOString(),
    };
    if (params.statusCode === 401) existing.count401 += 1;
    if (params.statusCode === 403) existing.count403 += 1;
    if (params.statusCode === 429) existing.count429 += 1;
    existing.lastSeenAt = new Date(now).toISOString();
    securityIpMap.set(params.ipAddress, existing);
  }
}

export function getApiPerformanceSnapshot(
  windowMinutes: 15 | 60 = 60,
  sortBy: 'p95' | 'errorRate' | 'count' = 'p95'
) {
  const nowMin = Math.floor(Date.now() / 60_000);
  const cutoffMin = nowMin - windowMinutes + 1;

  const series: Array<{
    timestamp: string;
    total: number;
    s2xx: number;
    s4xx: number;
    s5xx: number;
    p95Ms: number;
    errorRatePercent: number;
  }> = [];

  let totalRequests = 0;
  let s2xx = 0;
  let s3xx = 0;
  let s4xx = 0;
  let s5xx = 0;
  let timeouts = 0;
  let status401 = 0;
  let status403 = 0;
  const allLatencies: number[] = [];

  for (let m = cutoffMin; m <= nowMin; m++) {
    const b = buckets.get(m);
    const ts = new Date(m * 60_000).toISOString();
    if (!b) {
      series.push({
        timestamp: ts,
        total: 0,
        s2xx: 0,
        s4xx: 0,
        s5xx: 0,
        p95Ms: 0,
        errorRatePercent: 0,
      });
      continue;
    }

    totalRequests += b.total;
    s2xx += b.s2xx;
    s3xx += b.s3xx;
    s4xx += b.s4xx;
    s5xx += b.s5xx;
    timeouts += b.timeouts;
    status401 += b.status401;
    status403 += b.status403;
    allLatencies.push(...b.latenciesMs);

    const sortedB = [...b.latenciesMs].sort((a, bVal) => a - bVal);
    series.push({
      timestamp: ts,
      total: b.total,
      s2xx: b.s2xx,
      s4xx: b.s4xx,
      s5xx: b.s5xx,
      p95Ms: percentile(sortedB, 95),
      errorRatePercent: b.total > 0 ? Math.round((b.s5xx / b.total) * 1000) / 10 : 0,
    });
  }

  const sortedAll = [...allLatencies].sort((a, b) => a - b);
  const avgMs =
    sortedAll.length > 0
      ? Math.round((sortedAll.reduce((s, v) => s + v, 0) / sortedAll.length) * 10) / 10
      : 0;
  const rps = Math.round((totalRequests / (windowMinutes * 60)) * 100) / 100;
  const errorRatePercent =
    totalRequests > 0 ? Math.round(((s5xx + timeouts) / totalRequests) * 1000) / 10 : 0;

  const endpointList = Array.from(endpoints.values()).map((ep) => {
    const sorted = [...ep.latenciesMs].sort((a, b) => a - b);
    const epAvg =
      sorted.length > 0
        ? Math.round((sorted.reduce((s, v) => s + v, 0) / sorted.length) * 10) / 10
        : 0;
    const epErrRate = ep.count > 0 ? Math.round((ep.errorCount / ep.count) * 1000) / 10 : 0;
    return {
      method: ep.method,
      route: ep.route,
      category: ep.category,
      count: ep.count,
      errorCount: ep.errorCount,
      clientErrorCount: ep.clientErrorCount,
      errorRatePercent: epErrRate,
      avgMs: epAvg,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      lastSeenAt: ep.lastSeenAt,
    };
  });

  endpointList.sort((a, b) => {
    if (sortBy === 'errorRate') return b.errorRatePercent - a.errorRatePercent || b.errorCount - a.errorCount;
    if (sortBy === 'count') return b.count - a.count;
    return b.p95Ms - a.p95Ms;
  });

  return {
    windowMinutes,
    summary: {
      totalRequests,
      successfulRequests: s2xx + s3xx,
      failedRequests: s5xx + timeouts,
      s2xx,
      s3xx,
      s4xx,
      s5xx,
      timeouts,
      status401,
      status403,
      rps,
      errorRatePercent,
      avgMs,
      p50Ms: percentile(sortedAll, 50),
      p95Ms: percentile(sortedAll, 95),
      p99Ms: percentile(sortedAll, 99),
      slowRequestsCount: slowSamples.length,
    },
    series,
    topEndpoints: endpointList.slice(0, 20),
    slowRequests: slowSamples.slice(0, 25),
  };
}

export function getSecuritySpikeSnapshot() {
  const perf5m = getApiPerformanceSnapshot(15, 'count');
  const recent5mBuckets = perf5m.series.slice(-5);
  const sum5m4xx = recent5mBuckets.reduce((s, b) => s + b.s4xx, 0);
  const sum5m5xx = recent5mBuckets.reduce((s, b) => s + b.s5xx, 0);

  const suspiciousIps = Array.from(securityIpMap.entries())
    .map(([ip, stats]) => ({
      ip,
      ...stats,
      totalAuthErrors: stats.count401 + stats.count403 + stats.count429,
    }))
    .sort((a, b) => b.totalAuthErrors - a.totalAuthErrors)
    .slice(0, 15);

  return {
    last15m401: perf5m.summary.status401,
    last15m403: perf5m.summary.status403,
    last5m4xx: sum5m4xx,
    last5m5xx: sum5m5xx,
    suspiciousIps,
  };
}

export function resetHttpMetricsForTest(): void {
  buckets.clear();
  endpoints.clear();
  slowSamples.length = 0;
  securityIpMap.clear();
}

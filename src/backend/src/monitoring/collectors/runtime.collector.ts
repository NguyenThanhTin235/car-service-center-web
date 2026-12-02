import v8 from 'node:v8';
import { monitorEventLoopDelay, performance, EventLoopUtilization } from 'node:perf_hooks';
import { sanitizeHeaderText } from '../../utils/audit-sanitizer.util';

export interface RuntimeSample {
  timestamp: string;
  heapUsedMb: number;
  heapTotalMb: number;
  rssMb: number;
  eventLoopP95Ms: number;
  eventLoopMaxMs: number;
  eluPercent: number;
  processCpuPercent: number;
}

export interface RecentAppError {
  timestamp: string;
  module: string;
  errorCode: string;
  message: string;
  statusCode?: number;
  requestId?: string;
}

const MAX_SAMPLES = 60; // 15 minutes at 15s interval
const MAX_ERRORS = 50;
const SAMPLE_INTERVAL_MS = 15_000;

const startedAt = new Date();
const samples: RuntimeSample[] = [];
const recentErrors: RecentAppError[] = [];
const errorByModule = new Map<string, number>();

let totalAppErrors = 0;
let uncaughtExceptionsCount = 0;
let unhandledRejectionsCount = 0;
let samplerStarted = false;
let samplerTimer: NodeJS.Timeout | null = null;

const elHistogram = monitorEventLoopDelay({ resolution: 20 });
elHistogram.enable();
let lastElu: EventLoopUtilization = performance.eventLoopUtilization();
let lastCpuUsage = process.cpuUsage();
let lastCpuAt = Date.now();

function resolveHeapLimitMb(): number {
  const nodeOpts = process.env.NODE_OPTIONS || '';
  const match = nodeOpts.match(/--max-old-space-size=(\d+)/);
  if (match && Number(match[1]) > 0) {
    return Number(match[1]);
  }
  const stats = v8.getHeapStatistics();
  return Math.round(stats.heap_size_limit / (1024 * 1024));
}

function takeSample(): RuntimeSample {
  const mem = process.memoryUsage();
  const now = Date.now();
  const elapsedMs = Math.max(1, now - lastCpuAt);
  const cpuDelta = process.cpuUsage(lastCpuUsage);
  lastCpuUsage = process.cpuUsage();
  lastCpuAt = now;

  const cpuUsedMs = (cpuDelta.user + cpuDelta.system) / 1000;
  const processCpuPercent = Math.min(100, Math.round((cpuUsedMs / elapsedMs) * 1000) / 10);

  const eluDelta = performance.eventLoopUtilization(lastElu);
  lastElu = performance.eventLoopUtilization();

  const p95Ms = Math.round((elHistogram.percentile(95) / 1e6) * 100) / 100;
  const maxMs = Math.round((elHistogram.max / 1e6) * 100) / 100;
  elHistogram.reset();

  const sample: RuntimeSample = {
    timestamp: new Date(now).toISOString(),
    heapUsedMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
    heapTotalMb: Math.round((mem.heapTotal / (1024 * 1024)) * 10) / 10,
    rssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    eventLoopP95Ms: Number.isFinite(p95Ms) ? p95Ms : 0,
    eventLoopMaxMs: Number.isFinite(maxMs) ? maxMs : 0,
    eluPercent: Math.round((eluDelta.utilization || 0) * 1000) / 10,
    processCpuPercent,
  };

  samples.push(sample);
  if (samples.length > MAX_SAMPLES) {
    samples.shift();
  }

  return sample;
}

export function startRuntimeCollector(): void {
  if (samplerStarted) return;
  samplerStarted = true;
  takeSample();
  samplerTimer = setInterval(() => {
    takeSample();
  }, SAMPLE_INTERVAL_MS);
  samplerTimer.unref();
}

export function recordUncaughtException(): void {
  uncaughtExceptionsCount += 1;
}

export function recordUnhandledRejection(): void {
  unhandledRejectionsCount += 1;
}

export function recordAppError(entry: {
  module: string;
  errorCode: string;
  message: string;
  statusCode?: number;
  requestId?: string;
}): void {
  totalAppErrors += 1;
  const mod = sanitizeHeaderText(entry.module || 'UNKNOWN', 50);
  errorByModule.set(mod, (errorByModule.get(mod) || 0) + 1);

  const cleanMsg = sanitizeHeaderText(entry.message || 'Unknown error', 300)
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, 'Bearer [REDACTED]');

  recentErrors.unshift({
    timestamp: new Date().toISOString(),
    module: mod,
    errorCode: sanitizeHeaderText(entry.errorCode || 'INTERNAL_ERROR', 80),
    message: cleanMsg,
    statusCode: entry.statusCode,
    requestId: entry.requestId,
  });

  if (recentErrors.length > MAX_ERRORS) {
    recentErrors.pop();
  }
}

export function getRuntimeSnapshot(windowMinutes: 15 | 60 = 15) {
  const latest = samples[samples.length - 1] || takeSample();
  const heapLimitMb = resolveHeapLimitMb();
  const heapUsedPercent =
    heapLimitMb > 0 ? Math.round((latest.heapUsedMb / heapLimitMb) * 1000) / 10 : 0;

  const moduleDistribution = Array.from(errorByModule.entries())
    .map(([module, count]) => ({ module, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    startedAt: startedAt.toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    pid: process.pid,
    memory: {
      heapUsedMb: latest.heapUsedMb,
      heapTotalMb: latest.heapTotalMb,
      rssMb: latest.rssMb,
      heapLimitMb,
      heapUsedPercent,
    },
    eventLoop: {
      p95Ms: latest.eventLoopP95Ms,
      maxMs: latest.eventLoopMaxMs,
      utilizationPercent: latest.eluPercent,
    },
    processCpuPercent: latest.processCpuPercent,
    errors: {
      totalAppErrors,
      uncaughtExceptionsCount,
      unhandledRejectionsCount,
      byModule: moduleDistribution,
      recent: recentErrors.slice(0, 25),
    },
    series: windowMinutes === 15 ? [...samples] : [...samples],
  };
}

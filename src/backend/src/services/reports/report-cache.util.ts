import { createHash } from 'node:crypto';
import { getCache, setCache } from '../../utils/redis.util';

export const REPORT_CACHE_TTL_SECONDS = {
  historical: 60 * 60,
  live: 60,
  inventory: 30,
} as const;

const inFlightLoads = new Map<string, Promise<unknown>>();

function withSingleFlight<T>(key: string, load: () => Promise<T>): Promise<T> {
  const existing = inFlightLoads.get(key);
  if (existing) return existing as Promise<T>;

  const pending = Promise.resolve().then(load);
  inFlightLoads.set(key, pending);
  return pending.finally(() => {
    if (inFlightLoads.get(key) === pending) inFlightLoads.delete(key);
  });
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, stableValue(nested)])
    );
  }
  return value;
}

export function makeReportCacheKey(domain: string, query: unknown): string {
  const stableQuery = JSON.stringify(stableValue(query));
  const digest = createHash('sha256').update(stableQuery).digest('hex');
  return `reports:v2:${domain}:${digest}`;
}

export function reportCacheTtl(domain: string, isClosedHistorical: boolean): number {
  if (domain === 'inventory') return REPORT_CACHE_TTL_SECONDS.inventory;
  return isClosedHistorical ? REPORT_CACHE_TTL_SECONDS.historical : REPORT_CACHE_TTL_SECONDS.live;
}

export async function withReportCache<T>(
  domain: string,
  query: unknown,
  ttlSeconds: number,
  load: () => Promise<T>
): Promise<T> {
  const key = makeReportCacheKey(domain, query);
  if (process.env.NODE_ENV === 'test') return withSingleFlight(key, load);

  try {
    const cached = await getCache(key);
    if (cached) return JSON.parse(cached) as T;
  } catch {
    // Corrupt/unavailable cache is a miss; the source query remains authoritative.
  }

  return withSingleFlight(key, async () => {
    const result = await load();
    try {
      await setCache(key, JSON.stringify(result), ttlSeconds);
    } catch {
      // Cache failure must never fail a read-only report request.
    }
    return result;
  });
}

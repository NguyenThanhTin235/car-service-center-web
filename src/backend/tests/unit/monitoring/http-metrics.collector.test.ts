import { describe, it, expect, beforeEach } from 'vitest';
import {
  classifyEndpoint,
  getApiPerformanceSnapshot,
  normalizeRoutePattern,
  recordHttpMetric,
  resetHttpMetricsForTest,
} from '../../../src/monitoring/collectors/http-metrics.collector';

describe('http-metrics.collector', () => {
  beforeEach(() => {
    resetHttpMetricsForTest();
  });

  it('normalizes matched route patterns without exposing dynamic IDs or PII', () => {
    const reqMatched = {
      baseUrl: '/api/work-orders',
      route: { path: '/:id/handover' },
      path: '/123/handover',
    } as any;
    expect(normalizeRoutePattern(reqMatched)).toBe('/api/work-orders/:id/handover');

    const reqUnmatched = {
      baseUrl: '',
      path: '/api/users/secret-email@test.com',
    } as any;
    expect(normalizeRoutePattern(reqUnmatched)).toBe('UNMATCHED_ROUTE');
  });

  it('classifies CRUD vs AI_HEAVY endpoints and computes P50/P95/P99 & slow breakdowns', () => {
    expect(classifyEndpoint('/api/work-orders/:id')).toBe('STANDARD');
    expect(classifyEndpoint('/api/ai-chat/messages')).toBe('AI_HEAVY');

    for (let i = 1; i <= 20; i++) {
      recordHttpMetric({
        method: 'GET',
        route: '/api/work-orders',
        statusCode: i === 20 ? 500 : 200,
        durationMs: i === 20 ? 1500 : i * 20,
        dbMs: i === 20 ? 900 : 5,
        externalMs: 0,
        dbQueryCount: i === 20 ? 4 : 1,
        requestId: `req-${i}`,
      });
    }

    const snap = getApiPerformanceSnapshot(60, 'p95');
    expect(snap.summary.totalRequests).toBe(20);
    expect(snap.summary.s5xx).toBe(1);
    expect(snap.summary.errorRatePercent).toBe(5);
    expect(snap.summary.p95Ms).toBeGreaterThanOrEqual(380);
    expect(snap.slowRequests).toHaveLength(1);
    expect(snap.slowRequests[0].dbMs).toBe(900);
    expect(snap.slowRequests[0].appMs).toBe(600);
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { AuditAction, AuditStatus } from '@prisma/client';
import { runWithRequestContext } from '../../../src/utils/request-context.util';
import { auditLogService } from '../../../src/services/audit-log.service';
import prisma from '../../../src/utils/prisma';
import logger from '../../../src/loggers/logger';
import {
  computeAuditDiff,
  escapeCsvCell,
  sanitizeAuditPayload,
  sanitizeHeaderText,
} from '../../../src/utils/audit-sanitizer.util';
import { AwsMonitoringAdapter } from '../../../src/monitoring/aws/aws-monitoring.adapter';
import {
  classifyEndpoint,
  getApiPerformanceSnapshot,
  normalizeRoutePattern,
  recordHttpMetric,
  resetHttpMetricsForTest,
} from '../../../src/monitoring/collectors/http-metrics.collector';
import {
  maskSensitiveLogText,
  parseCloudWatchLogLine,
} from '../../../src/monitoring/aws/log-parser.util';

// Mock from tests/unit/audit-log.service.test.ts
vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

// ============================================================================
// Merged from: tests/unit/audit-log.service.test.ts
// ============================================================================
describe('AuditLogService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-362][NFR-SYS] propagates AsyncLocalStorage request context automatically on record()", async () => {
    const tx = {
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 1 }),
      },
    } as any;

    await runWithRequestContext(
      {
        requestId: 'req-trace-123',
        ipAddress: '10.0.0.5',
        userAgent: 'Mozilla/5.0',
        actorId: 7,
        actorEmail: 'admin@autocare.vn',
        actorName: 'Admin',
        actorRole: 'ADMIN',
      },
      async () => {
        await auditLogService.record(tx, {
          module: 'SYSTEM_CONFIG',
          action: AuditAction.CONFIG_CHANGE,
          entityType: 'SYSTEM_CONFIG',
          entityKey: 'MAINTENANCE',
          summary: 'Bật bảo trì',
          afterData: { enabled: true, secret: 'should-redact' },
        });
      }
    );

    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
    const arg = tx.auditLog.create.mock.calls[0][0].data;
    expect(arg.user_id).toBe(7);
    expect(arg.actor_role).toBe('ADMIN');
    expect(arg.ip_address).toBe('10.0.0.5');
    expect(arg.request_id).toBe('req-trace-123');
    expect(arg.after_data).toEqual({ enabled: true, secret: '[REDACTED]' });
  });

  it("[AT-UT-363][NFR-SYS] recordSafe() swallows DB errors and falls back to Winston logger", async () => {
    vi.mocked(prisma.auditLog.create).mockRejectedValueOnce(new Error('DB connection lost'));
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => logger);

    await expect(
      auditLogService.recordSafe({
        module: 'AUTH',
        action: AuditAction.LOGIN,
        entityType: 'AUTH_SESSION',
        status: AuditStatus.SUCCESS,
        summary: 'Đăng nhập thành công',
      })
    ).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("[AT-UT-364][NFR-SYS] recordLoginFailed() rate-limits repeated attempts for same (ip, email) without logging passwords", async () => {
    vi.mocked(prisma.auditLog.create).mockResolvedValue({ id: 1 } as any);

    await runWithRequestContext(
      { requestId: 'req-brute', ipAddress: '192.168.1.99', userAgent: 'Bot/1.0' },
      async () => {
        for (let i = 0; i < 8; i++) {
          await auditLogService.recordLoginFailed({
            email: 'victim@autocare.vn',
            portal: 'internal',
            reasonCode: 'INVALID_CREDENTIALS',
          });
        }
      }
    );

    // Throttled at 5 writes per 60s window
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(5);
    const firstPayload = vi.mocked(prisma.auditLog.create).mock.calls[0][0].data;
    expect(firstPayload.status).toBe(AuditStatus.FAILURE);
    expect(firstPayload.action).toBe(AuditAction.LOGIN_FAILED);
    expect(JSON.stringify(firstPayload)).not.toContain('password');
  });
});

// ============================================================================
// Merged from: tests/unit/audit-sanitizer.util.test.ts
// ============================================================================
describe('audit-sanitizer.util', () => {
  it("[AT-UT-365][NFR-SYS] redacts sensitive keys recursively while keeping safe fields", () => {
    const input = {
      email: 'admin@autocare.vn',
      password: 'SecretPassword123',
      nested: {
        otp_hash: 'hash-abc',
        accessToken: 'jwt-xyz',
        authorization: 'Bearer 123',
        safeNote: 'Cập nhật thành công',
      },
    };

    const sanitized = sanitizeAuditPayload(input) as Record<string, any>;
    expect(sanitized.email).toBe('admin@autocare.vn');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.nested.otp_hash).toBe('[REDACTED]');
    expect(sanitized.nested.accessToken).toBe('[REDACTED]');
    expect(sanitized.nested.authorization).toBe('[REDACTED]');
    expect(sanitized.nested.safeNote).toBe('Cập nhật thành công');
  });

  it("[AT-UT-366][NFR-SYS] truncates oversized payloads safely below maxBytes", () => {
    const bigPayload = { content: 'A'.repeat(25000) };
    const sanitized = sanitizeAuditPayload(bigPayload, 16384) as Record<string, any>;

    expect(sanitized._truncated).toBe(true);
    expect(sanitized._originalBytes).toBeGreaterThan(16384);
    expect(typeof sanitized.preview).toBe('string');
  });

  it("[AT-UT-367][NFR-SYS] computes diff with only changed fields + identity keys", () => {
    const before = { id: 10, fullName: 'Nguyễn A', phone: '0901111111', isActive: true };
    const after = { id: 10, fullName: 'Nguyễn B', phone: '0901111111', isActive: false };

    const diff = computeAuditDiff(before, after, ['id', 'fullName', 'phone', 'isActive']);
    expect(diff.before).toEqual({ id: 10, fullName: 'Nguyễn A', isActive: true });
    expect(diff.after).toEqual({ id: 10, fullName: 'Nguyễn B', isActive: false });
  });

  it("[AT-UT-368][NFR-SYS] strips control characters in header text to prevent log injection", () => {
    const dirty = 'Login\r\nFake-Log: Admin\x00';
    expect(sanitizeHeaderText(dirty)).toBe('Login Fake-Log: Admin');
  });

  it("[AT-UT-369][NFR-SYS] neutralizes CSV formula injection prefixes", () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-2+3')).toBe(`"'-2+3"`);
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe(`"'@SUM(A1:A2)"`);
    expect(escapeCsvCell('Normal text')).toBe(`"Normal text"`);
  });
});

// ============================================================================
// Merged from: tests/unit/monitoring/aws-monitoring.adapter.test.ts
// ============================================================================
describe('AwsMonitoringAdapter', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.AWS_EC2_INSTANCE_ID;
    delete process.env.AWS_RDS_INSTANCE_ID;
    delete process.env.AWS_ACCOUNT_ID;
    delete process.env.AWS_EXECUTION_ENV;
    delete process.env.AWS_ENABLE_MONITORING;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("[AT-UT-370][NFR-SYS] returns UNCONFIGURED (never fake numbers) when AWS resource IDs are not set", async () => {
    const adapter = new AwsMonitoringAdapter();

    const metrics = await adapter.getInfraMetrics('1h');
    expect(metrics.sourceStatus).toBe('UNCONFIGURED');
    expect(metrics.data).toBeNull();

    const budget = await adapter.getMonthlyBudget();
    expect(budget.sourceStatus).toBe('UNCONFIGURED');
    expect(budget.data).toBeNull();

    const logs = await adapter.queryLogs({ groupKey: 'prod-app' });
    expect(logs.sourceStatus).toBe('UNCONFIGURED');
    expect(logs.data.events).toEqual([]);
  });

  it("[AT-UT-371][NFR-SYS] rejects any Log Group key outside the hardcoded whitelist", async () => {
    const adapter = new AwsMonitoringAdapter();
    await expect(
      adapter.queryLogs({ groupKey: 'arbitrary-group' as any })
    ).rejects.toThrow('Log Group không nằm trong danh sách cho phép');
  });
});

// ============================================================================
// Merged from: tests/unit/monitoring/http-metrics.collector.test.ts
// ============================================================================
describe('http-metrics.collector', () => {
  beforeEach(() => {
    resetHttpMetricsForTest();
  });

  it("[AT-UT-372][NFR-SYS] normalizes matched route patterns without exposing dynamic IDs or PII", () => {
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

  it("[AT-UT-373][NFR-SYS] classifies CRUD vs AI_HEAVY endpoints and computes P50/P95/P99 & slow breakdowns", () => {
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

// ============================================================================
// Merged from: tests/unit/monitoring/log-parser.util.test.ts
// ============================================================================
describe('log-parser.util', () => {
  it("[AT-UT-374][NFR-SYS] masks Bearer JWTs and sensitive key-value pairs", () => {
    const raw = 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.sig123 password=mysecret';
    const masked = maskSensitiveLogText(raw);
    expect(masked).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(masked).not.toContain('mysecret');
    expect(masked).toContain('[JWT_REDACTED]');
    expect(masked).toContain('password=[REDACTED]');
  });

  it("[AT-UT-375][NFR-SYS] parses Winston JSON production logs accurately", () => {
    const line = JSON.stringify({
      level: 'error',
      message: 'Payment failed with token=abc123',
      timestamp: '2026-12-02T03:00:00.000Z',
      service: 'car-service-backend',
      requestId: 'req-99',
    });

    const parsed = parseCloudWatchLogLine({
      eventId: 'ev-1',
      timestampMs: 1700000000000,
      logStreamName: 'backend-1',
      rawMessage: line,
    });

    expect(parsed.level).toBe('ERROR');
    expect(parsed.service).toBe('car-service-backend');
    expect(parsed.requestId).toBe('req-99');
    expect(parsed.message).toContain('token=[REDACTED]');
  });

  it("[AT-UT-376][NFR-SYS] parses Nginx CLF 500 access logs and Next.js plain text logs", () => {
    const nginxLine = '10.0.0.1 - - [02/Dec/2026:10:00:00 +0000] "POST /api/invoices HTTP/1.1" 502 150 "-" "Mozilla/5.0"';
    const parsedNginx = parseCloudWatchLogLine({
      eventId: 'ev-2',
      timestampMs: 1700000000000,
      logStreamName: 'nginx-access',
      rawMessage: nginxLine,
    });
    expect(parsedNginx.level).toBe('ERROR');
    expect(parsedNginx.service).toBe('nginx');

    const nextLine = 'Ready in 1.2s on port 3001';
    const parsedNext = parseCloudWatchLogLine({
      eventId: 'ev-3',
      timestampMs: 1700000000000,
      logStreamName: 'internal-web-1',
      rawMessage: nextLine,
    });
    expect(parsedNext.level).toBe('INFO');
    expect(parsedNext.service).toBe('internal-web');
  });
});

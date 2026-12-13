import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';

// Mock from tests/integration/monitoring.integration.test.ts
vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: vi.fn() },
    auditLog: { create: vi.fn(), count: vi.fn().mockResolvedValue(0) },
    appointment: { count: vi.fn().mockResolvedValue(0) },
    intakeRecord: { count: vi.fn().mockResolvedValue(0) },
    workOrder: { count: vi.fn().mockResolvedValue(0) },
    job: { count: vi.fn().mockResolvedValue(0) },
    invoice: { count: vi.fn().mockResolvedValue(0) },
    payment: { count: vi.fn().mockResolvedValue(0) },
    qcRecord: { count: vi.fn().mockResolvedValue(0) },
    woService: { count: vi.fn().mockResolvedValue(0) },
    notification: { findMany: vi.fn().mockResolvedValue([]) },
    $queryRaw: vi.fn().mockResolvedValue([]),
  },
}));

// ============================================================================
// Merged from: tests/integration/monitoring.integration.test.ts
// ============================================================================
describe('Integration API - System Monitoring (/api/monitoring)', () => {
  const adminToken = generateToken({
    id: 1,
    email: 'admin@autocare.vn',
    fullName: 'Quản trị viên',
    roles: ['ADMIN'],
  });

  const managerToken = generateToken({
    id: 2,
    email: 'manager@autocare.vn',
    fullName: 'Quản lý',
    roles: ['MANAGER'],
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.auditLog.create).mockResolvedValue({ id: 1 } as any);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([]);
  });

  it("[AT-API-162][NFR-SYS] Public health probes /health/live and /health/ready return 200 when DB is up", async () => {
    const live = await request(app).get('/health/live');
    expect(live.status).toBe(200);
    expect(live.body.data.status).toBe('alive');

    const ready = await request(app).get('/health/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.data.checks.database).toBe('up');
  });

  it("[AT-API-163][NFR-SYS] Enforces 401/403 RBAC on /api/monitoring/* (ADMIN only)", async () => {
    const unauth = await request(app).get('/api/monitoring/overview');
    expect(unauth.status).toBe(401);

    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'MANAGER' } }],
    } as any);
    const forbidden = await request(app)
      .get('/api/monitoring/overview')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(forbidden.status).toBe(403);
  });

  it("[AT-API-164][NFR-SYS] Returns 200 partial overview for ADMIN even when AWS is unconfigured locally", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'ADMIN' } }],
    } as any);

    const envKeys = [
      'AWS_EC2_INSTANCE_ID',
      'AWS_RDS_INSTANCE_ID',
      'AWS_EXECUTION_ENV',
      'AWS_ENABLE_MONITORING',
      'AWS_ACCOUNT_ID',
    ] as const;
    const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
    for (const k of envKeys) {
      delete process.env[k];
    }

    try {
      const res = await request(app)
        .get('/api/monitoring/overview')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.runtime).toBeDefined();
      expect(res.body.data.api).toBeDefined();
      expect(res.body.data.infrastructure.sourceStatus).toBe('UNCONFIGURED');
    } finally {
      for (const k of envKeys) {
        if (savedEnv[k] === undefined) {
          delete process.env[k];
        } else {
          process.env[k] = savedEnv[k];
        }
      }
    }
  });

  it("[AT-API-165][NFR-SYS] Rejects non-whitelisted Log Group in /api/monitoring/infra/logs with 400", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'ADMIN' } }],
    } as any);

    const res = await request(app)
      .get('/api/monitoring/infra/logs?group=etc-passwd')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
  });

  it("[AT-API-166][NFR-SYS] Returns 200 for application, api-performance, integrations, business-health, security-availability, and alerts", async () => {
    const paths = [
      '/api/monitoring/application',
      '/api/monitoring/api-performance',
      '/api/monitoring/integrations',
      '/api/monitoring/business-health',
      '/api/monitoring/security-availability',
      '/api/monitoring/alerts',
    ];

    for (const p of paths) {
      vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
        is_active: true,
        roles: [{ role: { name: 'ADMIN' } }],
      } as any);
      const res = await request(app)
        .get(p)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    }
  });
});

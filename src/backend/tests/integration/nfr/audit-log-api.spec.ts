import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';

// Mock from tests/integration/audit-log.integration.test.ts
vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

// ============================================================================
// Merged from: tests/integration/audit-log.integration.test.ts
// ============================================================================
describe('Integration API - System Audit Log (/api/audit-logs)', () => {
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

  const customerToken = generateToken({
    id: 3,
    email: 'customer@gmail.com',
    fullName: 'Khách hàng',
    roles: ['CUSTOMER'],
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.auditLog.create).mockResolvedValue({ id: 999 } as any);
  });

  it("[AT-API-156][NFR-SYS] 401 when unauthenticated", async () => {
    const res = await request(app).get('/api/audit-logs');
    expect(res.status).toBe(401);
  });

  it("[AT-API-157][NFR-SYS] 403 when non-ADMIN (MANAGER or CUSTOMER) accesses /api/audit-logs", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'MANAGER' } }],
    } as any);
    const resManager = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(resManager.status).toBe(403);

    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'CUSTOMER' } }],
    } as any);
    const resCustomer = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(resCustomer.status).toBe(403);
  });

  it("[AT-API-158][NFR-SYS] 200 for ADMIN listing with standard envelope and WITHOUT heavy beforeData/afterData", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'ADMIN' } }],
    } as any);
    vi.mocked(prisma.auditLog.findMany).mockResolvedValueOnce([
      {
        id: 101,
        user_id: 1,
        actor_name: 'Quản trị viên',
        actor_email: 'admin@autocare.vn',
        actor_role: 'ADMIN',
        module: 'SYSTEM_CONFIG',
        action: 'CONFIG_CHANGE',
        entity_type: 'SYSTEM_CONFIG',
        entity_id: null,
        entity_key: 'MAINTENANCE',
        status: 'SUCCESS',
        summary: 'Bật chế độ bảo trì hệ thống',
        error_code: null,
        ip_address: '127.0.0.1',
        request_id: 'req-1',
        created_at: new Date('2026-12-02T02:00:00.000Z'),
      },
    ] as any);
    vi.mocked(prisma.auditLog.count).mockResolvedValueOnce(1);

    const res = await request(app)
      .get('/api/audit-logs?module=SYSTEM_CONFIG&page=1&limit=20')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].beforeData).toBeUndefined();
    expect(res.body.data[0].afterData).toBeUndefined();
  });

  it("[AT-API-159][NFR-SYS] 200 for ADMIN detail including beforeData & afterData", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'ADMIN' } }],
    } as any);
    vi.mocked(prisma.auditLog.findUnique).mockResolvedValueOnce({
      id: 101,
      user_id: 1,
      actor_name: 'Quản trị viên',
      actor_email: 'admin@autocare.vn',
      actor_role: 'ADMIN',
      module: 'SYSTEM_CONFIG',
      action: 'CONFIG_CHANGE',
      entity_type: 'SYSTEM_CONFIG',
      entity_id: null,
      entity_key: 'MAINTENANCE',
      status: 'SUCCESS',
      summary: 'Bật chế độ bảo trì hệ thống',
      before_data: { enabled: false },
      after_data: { enabled: true },
      error_code: null,
      ip_address: '127.0.0.1',
      user_agent: 'Mozilla/5.0',
      request_id: 'req-1',
      created_at: new Date('2026-12-02T02:00:00.000Z'),
      user: { id: 1, full_name: 'Quản trị viên', email: 'admin@autocare.vn', is_active: true },
    } as any);

    const res = await request(app)
      .get('/api/audit-logs/101')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.beforeData).toEqual({ enabled: false });
    expect(res.body.data.afterData).toEqual({ enabled: true });
  });

  it("[AT-API-160][NFR-SYS] Enforces append-only immutability (rejects POST/PUT/PATCH/DELETE)", async () => {
    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
        is_active: true,
        roles: [{ role: { name: 'ADMIN' } }],
      } as any);
      const res = await request(app)[method]('/api/audit-logs/101')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    }
  });

  it("[AT-API-161][NFR-SYS] Exports UTF-8 BOM CSV with formula injection neutralized", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [{ role: { name: 'ADMIN' } }],
    } as any);
    vi.mocked(prisma.auditLog.findMany).mockResolvedValueOnce([
      {
        id: 200,
        user_id: 1,
        actor_name: '=CMD|calc',
        actor_email: 'admin@autocare.vn',
        actor_role: 'ADMIN',
        module: 'AUTH',
        action: 'LOGIN',
        entity_type: 'AUTH_SESSION',
        entity_id: 1,
        entity_key: 'admin@autocare.vn',
        status: 'SUCCESS',
        summary: 'Đăng nhập thành công',
        error_code: null,
        ip_address: '127.0.0.1',
        request_id: 'req-csv',
        created_at: new Date('2026-12-02T02:00:00.000Z'),
      },
    ] as any);

    const res = await request(app)
      .get('/api/audit-logs/export')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text.charCodeAt(0)).toBe(0xfeff);
    expect(res.text).toContain(`"'=CMD|calc"`);
  });
});

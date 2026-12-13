import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import prisma from '../../../src/utils/prisma';
import { CONFIG_CATALOG_KEYS, DEFAULT_MAINTENANCE_CONFIG } from '../../../src/services/system-config.service';

vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: { recordSafe: vi.fn().mockResolvedValue(undefined) },
}));

// Mock from tests/integration/system-config-maintenance.routes.test.ts
vi.mock('../../../src/middlewares/auth.middleware', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/middlewares/auth.middleware')>();
  return {
    ...actual,
    authenticate: (req: any, _res: any, next: any) => {
      req.user = { id: 1, roles: mockState.roles, email: 'admin@autocare.vn' };
      next();
    },
    authorize:
      (...roles: string[]) =>
      (req: any, res: any, next: any) => {
        const userRoles: string[] = req.user?.roles || [];
        if (roles.some((r) => userRoles.includes(r))) {
          next();
          return;
        }
        res.status(403).json({ success: false, message: 'Forbidden' });
      },
  };
});

// Mock from tests/integration/system-config-maintenance.routes.test.ts
vi.mock('../../../src/utils/jwt.util', () => ({
  verifyAccessToken: (token: string) => {
    if (token === 'staff-token') {
      return { id: 1, email: 'admin@autocare.vn', roles: ['ADMIN'] };
    }
    return { id: 99, email: 'customer@autocare.vn', roles: ['CUSTOMER'] };
  },
}));

// ============================================================================
// Merged from: tests/integration/system-config-maintenance.routes.test.ts
// ============================================================================
const mockState = vi.hoisted(() => ({
  roles: ['ADMIN'] as string[],
}));



describe('Integration - System Config & Maintenance Guard Routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockState.roles = ['ADMIN'];
  });

  it("[AT-API-066][UC-57] GET /api/public/system-status trả về workshop, appearance và maintenance PRE_MAINTENANCE_WARNING khi nằm trong N phút", async () => {
    const startAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const endAt = new Date(Date.now() + 65 * 60_000).toISOString();

    vi.spyOn(prisma.systemCatalog, 'findFirst').mockImplementation(async (args: any) => {
      if (args?.where?.name === CONFIG_CATALOG_KEYS.MAINTENANCE) {
        return {
          id: 10,
          catalog_type: 'TERMS',
          name: CONFIG_CATALOG_KEYS.MAINTENANCE,
          description: JSON.stringify({
            ...DEFAULT_MAINTENANCE_CONFIG,
            enabled: false,
            scheduleEnabled: true,
            scheduledStartAt: startAt,
            estimatedEndAt: endAt,
            notifyBeforeMinutes: 15,
          }),
          is_active: true,
          sort_order: 9999,
        } as any;
      }
      return null;
    });

    const res = await request(app).get('/api/public/system-status');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.maintenance.status).toBe('PRE_MAINTENANCE_WARNING');
    expect(res.body.data.maintenance.isInWarningWindow).toBe(true);
    expect(res.body.data.workshop).toBeDefined();
    expect(res.body.data.appearance).toBeDefined();
  });

  it("[AT-API-067][UC-57] PUT /api/system-config/maintenance chỉ cho phép ADMIN (403 với CUSTOMER/SA)", async () => {
    mockState.roles = ['SA'];
    const res = await request(app)
      .put('/api/system-config/maintenance')
      .send({ ...DEFAULT_MAINTENANCE_CONFIG, enabled: true });

    expect(res.status).toBe(403);
  });

  it("[AT-API-068][UC-57] maintenanceGuard chặn API khách hàng với 503 SYSTEM_MAINTENANCE khi bật bảo trì, nhưng vẫn cho qua /health, /api/payments/sepay/ipn và Admin", async () => {
    vi.spyOn(prisma.systemCatalog, 'findFirst').mockImplementation(async (args: any) => {
      if (args?.where?.name === CONFIG_CATALOG_KEYS.MAINTENANCE) {
        return {
          id: 11,
          catalog_type: 'TERMS',
          name: CONFIG_CATALOG_KEYS.MAINTENANCE,
          description: JSON.stringify({
            ...DEFAULT_MAINTENANCE_CONFIG,
            enabled: true,
            title: 'Đang nâng cấp hệ thống',
          }),
          is_active: true,
          sort_order: 9999,
        } as any;
      }
      return null;
    });

    // 1. Customer bị chặn 503
    const custRes = await request(app)
      .get('/api/appointments')
      .set('Authorization', 'Bearer customer-token');
    expect(custRes.status).toBe(503);
    expect(custRes.body.error.code).toBe('SYSTEM_MAINTENANCE');

    // 2. SePay IPN vẫn được cho qua
    const sepayRes = await request(app).get('/api/payments/sepay/ipn');
    expect(sepayRes.status).toBe(200);

    // 3. Admin vẫn gọi được API hệ thống
    const adminRes = await request(app)
      .get('/api/system-config/maintenance')
      .set('Authorization', 'Bearer staff-token')
      .set('x-portal', 'internal');
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.status).toBe('MAINTENANCE');
  });
});

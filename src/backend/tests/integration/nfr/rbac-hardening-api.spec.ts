import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import prisma from '../../../src/utils/prisma';
import { generateToken } from '../../../src/utils/jwt.util';

// Mock from tests/integration/rbac.integration.test.ts
vi.mock('../../../src/utils/prisma', () => ({
  default: {
    $queryRaw: vi.fn().mockResolvedValue([{ 1: 1 }]),
    user: { findUnique: vi.fn() },
    role: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    permission: { findMany: vi.fn() },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  },
}));

// Mock from tests/integration/rbac.integration.test.ts
vi.mock('../../../src/utils/redis.util', () => ({
  getCache: vi.fn().mockResolvedValue(null),
  setCache: vi.fn().mockResolvedValue(undefined),
  delCache: vi.fn().mockResolvedValue(undefined),
  mgetCache: vi.fn().mockResolvedValue([null, null, null]),
  getRedisHealthStatus: vi.fn().mockReturnValue({ status: 'degraded', mode: 'memory-fallback' }),
  pingRedis: vi.fn().mockResolvedValue({ status: 'degraded', mode: 'memory-fallback', latencyMs: null }),
}));

// ============================================================================
// Merged from: tests/integration/rbac.integration.test.ts
// ============================================================================
describe('Integration API - RBAC & Route Hardening', () => {
  const adminToken = generateToken({ id: 1, email: 'admin@test.com', roles: ['ADMIN'] });
  const saToken = generateToken({ id: 2, email: 'sa@test.com', roles: ['SA'] });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-API-167][UC-23] Blocks unauthenticated access to hardened /api/customers and /api/upload with 401", async () => {
    const custRes = await request(app).get('/api/customers');
    expect(custRes.status).toBe(401);

    const uploadRes = await request(app).post('/api/upload');
    expect(uploadRes.status).toBe(401);

    const rbacRes = await request(app).get('/api/rbac/roles');
    expect(rbacRes.status).toBe(401);
  });

  it("[AT-API-168][UC-56] Enforces 403 on /api/rbac/roles when user lacks rbac.role.view", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [
        {
          role: {
            name: 'SA',
            code: 'SERVICE_ADVISOR',
            portal_scope: 'INTERNAL',
            is_active: true,
            is_assignable_permissions: true,
            permissions: [{ permission: { code: 'workshop.work_order.view' } }],
          },
        },
      ],
    } as any);

    const res = await request(app)
      .get('/api/rbac/roles')
      .set('Authorization', `Bearer ${saToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("[AT-API-169][UC-03] Allows ADMIN with rbac.role.view to list roles", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [
        {
          role: {
            name: 'ADMIN',
            code: 'ADMIN',
            portal_scope: 'INTERNAL',
            is_active: true,
            is_assignable_permissions: true,
            permissions: [{ permission: { code: 'rbac.role.view' } }],
          },
        },
      ],
    } as any);
    vi.mocked(prisma.role.findMany).mockResolvedValueOnce([
      {
        id: 1,
        name: 'ADMIN',
        code: 'ADMIN',
        display_name: 'Quản trị viên',
        description: '',
        portal_scope: 'INTERNAL',
        is_system: true,
        is_assignable_permissions: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        _count: { users: 1, permissions: 50 },
      },
    ] as any);

    const res = await request(app)
      .get('/api/rbac/roles')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].code).toBe('ADMIN');
  });

  it("[AT-API-170][UC-56] Rejects assigning permissions to TECHNICIAN via API (400)", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [
        {
          role: {
            name: 'ADMIN',
            code: 'ADMIN',
            portal_scope: 'INTERNAL',
            is_active: true,
            is_assignable_permissions: true,
            permissions: [{ permission: { code: 'rbac.role.assign_permission' } }],
          },
        },
      ],
    } as any);
    vi.mocked(prisma.role.findUnique).mockResolvedValueOnce({
      id: 5,
      name: 'TECHNICIAN',
      code: 'TECHNICIAN',
      portal_scope: 'NONE',
      is_assignable_permissions: false,
      permissions: [],
    } as any);

    const res = await request(app)
      .put('/api/rbac/roles/5/permissions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ permissionCodes: ['workshop.job.view'] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('IDENTITY_ONLY_ROLE');
  });

  it("[AT-API-171][UC-03] Returns permissions on /api/auth/me/permissions for authenticated user", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      is_active: true,
      roles: [
        {
          role: {
            name: 'SA',
            code: 'SERVICE_ADVISOR',
            portal_scope: 'INTERNAL',
            is_active: true,
            is_assignable_permissions: true,
            permissions: [{ permission: { code: 'workshop.work_order.view' } }],
          },
        },
      ],
    } as any);

    const res = await request(app)
      .get('/api/auth/me/permissions')
      .set('Authorization', `Bearer ${saToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.permissions).toEqual(['workshop.work_order.view']);
  });
});

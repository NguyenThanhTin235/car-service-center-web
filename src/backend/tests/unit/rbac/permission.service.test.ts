import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requirePermissions, requireAnyPermission } from '../../../src/middlewares/permission.middleware';
import { rbacService, RbacHttpError } from '../../../src/rbac/rbac.service';
import prisma from '../../../src/utils/prisma';

vi.mock('../../../src/utils/prisma', () => ({
  default: {
    role: {
      findUnique: vi.fn(),
    },
    permission: {
      findMany: vi.fn(),
    },
    rolePermission: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: { recordSafe: vi.fn() },
}));

function mockRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('RBAC Permission Middleware & Service Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requirePermissions returns 401 when unauthenticated', () => {
    const mw = requirePermissions('rbac.role.view');
    const req: any = { method: 'GET', baseUrl: '/api/rbac', path: '/roles' };
    const res = mockRes();
    const next = vi.fn();

    mw(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('requirePermissions returns 403 when user lacks required permission', () => {
    const mw = requirePermissions('rbac.role.assign_permission');
    const req: any = {
      method: 'PUT',
      baseUrl: '/api/rbac',
      path: '/roles/1/permissions',
      user: {
        id: 2,
        email: 'sa@test.com',
        roles: ['SA'],
        permissions: ['workshop.work_order.view'],
      },
    };
    const res = mockRes();
    const next = vi.fn();

    mw(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('requireAnyPermission allows when at least one permission matches', () => {
    const mw = requireAnyPermission('crm.vehicle.delete', 'crm.vehicle.update');
    const req: any = {
      method: 'DELETE',
      baseUrl: '/api/vehicles',
      path: '/1',
      user: {
        id: 5,
        email: 'customer@test.com',
        roles: ['CUSTOMER'],
        permissions: ['crm.vehicle.update'],
      },
    };
    const res = mockRes();
    const next = vi.fn();

    mw(req, res, next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('rejects assigning permissions to identity-only TECHNICIAN role', async () => {
    vi.mocked(prisma.role.findUnique).mockResolvedValueOnce({
      id: 5,
      name: 'TECHNICIAN',
      code: 'TECHNICIAN',
      portal_scope: 'NONE',
      is_assignable_permissions: false,
      permissions: [],
    } as any);

    await expect(
      rbacService.updateRolePermissions(5, ['workshop.job.view'], 1)
    ).rejects.toThrow(RbacHttpError);
  });

  it('rejects revoking locked_for_admin permissions from ADMIN role', async () => {
    vi.mocked(prisma.role.findUnique).mockResolvedValueOnce({
      id: 1,
      name: 'ADMIN',
      code: 'ADMIN',
      portal_scope: 'INTERNAL',
      is_assignable_permissions: true,
      permissions: [],
    } as any);
    vi.mocked(prisma.permission.findMany)
      .mockResolvedValueOnce([{ id: 1, code: 'user.account.view' }] as any)
      .mockResolvedValueOnce([{ code: 'rbac.role.assign_permission' }] as any);

    await expect(
      rbacService.updateRolePermissions(1, ['user.account.view'], 1)
    ).rejects.toMatchObject({ code: 'CANNOT_REVOKE_ADMIN_CORE_PERMS' });
  });
});

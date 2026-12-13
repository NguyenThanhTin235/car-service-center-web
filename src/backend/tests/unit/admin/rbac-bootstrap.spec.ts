import { describe, expect, it, vi } from 'vitest';
import { ensureRbacBootstrapped } from '../../../src/rbac/rbac.bootstrap';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_CATALOG,
  SYSTEM_ROLES_CATALOG,
} from '../../../src/rbac/permission.catalog';

describe('ensureRbacBootstrapped', () => {
  it('seeds all system roles, permissions, and default grants when role_permissions is empty', async () => {
    let nextRoleId = 1;
    let nextPermId = 1;
    const rolesByCode = new Map<string, { id: number; code: string; name: string; display_name: string | null; description: string | null }>();

    const mockPrisma = {
      role: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(async ({ data }) => {
          const row = { id: nextRoleId++, ...data };
          rolesByCode.set(data.code, row);
          return row;
        }),
        update: vi.fn(),
      },
      permission: {
        upsert: vi.fn().mockImplementation(async ({ create }) => ({
          id: nextPermId++,
          ...create,
        })),
      },
      rolePermission: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        count: vi.fn().mockResolvedValue(0),
        createMany: vi.fn().mockImplementation(async ({ data }) => ({
          count: data.length,
        })),
      },
    };

    const summary = await ensureRbacBootstrapped(mockPrisma as never);

    expect(summary.rolesSynced).toBe(SYSTEM_ROLES_CATALOG.length);
    expect(summary.permissionsSynced).toBe(PERMISSION_CATALOG.length);

    const expectedDefaultGrants = Object.values(DEFAULT_ROLE_PERMISSIONS).reduce(
      (sum, list) => sum + list.length,
      0
    );
    expect(summary.rolePermissionsAdded).toBe(expectedDefaultGrants);
    expect(mockPrisma.rolePermission.deleteMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.rolePermission.createMany).toHaveBeenCalled();
  });

  it('preserves custom permissions on existing roles while enforcing lockedForAdmin and clearing non-assignable roles', async () => {
    let roleIdx = 1;
    let permIdx = 1;
    const existingRoles = new Map(
      SYSTEM_ROLES_CATALOG.map((r) => [
        r.name,
        {
          id: roleIdx++,
          name: r.name,
          code: null,
          display_name: null,
          description: null,
          portal_scope: 'INTERNAL',
        },
      ])
    );

    const lockedAdminCount = PERMISSION_CATALOG.filter((p) => p.lockedForAdmin).length;

    const mockPrisma = {
      role: {
        findFirst: vi.fn().mockImplementation(async ({ where }) => {
          const name = where?.OR?.[0]?.name;
          return existingRoles.get(name) ?? null;
        }),
        create: vi.fn(),
        update: vi.fn().mockImplementation(async ({ where, data }) => ({
          id: where.id,
          ...data,
        })),
      },
      permission: {
        upsert: vi.fn().mockImplementation(async ({ create }) => ({
          id: permIdx++,
          ...create,
        })),
      },
      rolePermission: {
        deleteMany: vi.fn().mockResolvedValue({ count: 2 }),
        count: vi.fn().mockResolvedValue(5),
        createMany: vi.fn().mockImplementation(async ({ data }) => ({
          count: data.length,
        })),
      },
    };

    const summary = await ensureRbacBootstrapped(mockPrisma as never);

    expect(summary.rolesSynced).toBe(SYSTEM_ROLES_CATALOG.length);
    expect(summary.permissionsSynced).toBe(PERMISSION_CATALOG.length);
    // Only ADMIN should receive lockedForAdmin permissions; other roles with count > 0 are untouched
    expect(mockPrisma.rolePermission.createMany).toHaveBeenCalledTimes(1);
    expect(summary.rolePermissionsAdded).toBe(lockedAdminCount);
    // CUSTOMER role portal_scope should be corrected back to CUSTOMER
    const customerUpdateCall = mockPrisma.role.update.mock.calls.find(
      ([args]) => args.data.code === 'CUSTOMER'
    );
    expect(customerUpdateCall?.[0].data.portal_scope).toBe('CUSTOMER');
    // TECHNICIAN (non-assignable) should have stray permissions cleared
    expect(mockPrisma.rolePermission.deleteMany).toHaveBeenCalledTimes(1);
  });
});

import { PrismaClient, RolePortalScope } from '@prisma/client';
import prisma from '../utils/prisma';
import logger from '../loggers/logger';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_CATALOG,
  SYSTEM_ROLES_CATALOG,
} from './permission.catalog';

export interface RbacBootstrapSummary {
  rolesSynced: number;
  permissionsSynced: number;
  rolePermissionsAdded: number;
}

/**
 * Idempotent RBAC catalog & default role-permission bootstrap for startup.
 * Safe to run on every container boot in Production/Staging:
 * - Backfills `code`, `portal_scope`, `is_system`, `is_assignable_permissions` on system roles
 *   (fixes legacy CUSTOMER role defaulting to INTERNAL after migration).
 * - Upserts the canonical PERMISSION_CATALOG.
 * - Ensures identity-only roles (e.g. TECHNICIAN) carry zero system permissions.
 * - Seeds DEFAULT_ROLE_PERMISSIONS only for system roles with 0 existing permissions,
 *   never overwriting valid admin customizations; always preserves `lockedForAdmin` on ADMIN.
 */
export async function ensureRbacBootstrapped(
  prismaClient: Pick<PrismaClient, 'role' | 'permission' | 'rolePermission'> = prisma
): Promise<RbacBootstrapSummary> {
  const roleMap = new Map<string, { id: number; code: string; isAssignable: boolean }>();

  for (const r of SYSTEM_ROLES_CATALOG) {
    const existing = await prismaClient.role.findFirst({
      where: {
        OR: [{ name: r.name }, { code: r.code }],
      },
    });

    const saved = existing
      ? await prismaClient.role.update({
          where: { id: existing.id },
          data: {
            code: r.code,
            display_name: existing.display_name || r.displayName,
            description: existing.description || r.description,
            portal_scope: r.portalScope as RolePortalScope,
            is_system: true,
            is_assignable_permissions: r.isAssignablePermissions,
            is_active: true,
          },
        })
      : await prismaClient.role.create({
          data: {
            name: r.name,
            code: r.code,
            display_name: r.displayName,
            description: r.description,
            portal_scope: r.portalScope as RolePortalScope,
            is_system: true,
            is_assignable_permissions: r.isAssignablePermissions,
            is_active: true,
          },
        });

    roleMap.set(r.code, {
      id: saved.id,
      code: r.code,
      isAssignable: r.isAssignablePermissions,
    });
  }

  const permIdByCode = new Map<string, number>();
  for (const p of PERMISSION_CATALOG) {
    const saved = await prismaClient.permission.upsert({
      where: { code: p.code },
      update: {
        module: p.module,
        resource: p.resource,
        action: p.action,
        name: p.name,
        description: p.description,
        is_system: true,
        is_critical: Boolean(p.isCritical),
        locked_for_admin: Boolean(p.lockedForAdmin),
      },
      create: {
        code: p.code,
        module: p.module,
        resource: p.resource,
        action: p.action,
        name: p.name,
        description: p.description,
        is_system: true,
        is_critical: Boolean(p.isCritical),
        locked_for_admin: Boolean(p.lockedForAdmin),
      },
    });
    permIdByCode.set(p.code, saved.id);
  }

  let rolePermissionsAdded = 0;
  for (const [roleCode, info] of roleMap.entries()) {
    if (!info.isAssignable) {
      await prismaClient.rolePermission.deleteMany({
        where: { role_id: info.id },
      });
      continue;
    }

    const existingCount = await prismaClient.rolePermission.count({
      where: { role_id: info.id },
    });

    if (existingCount === 0 || roleCode === 'ADMIN') {
      const targetCodes =
        existingCount === 0
          ? DEFAULT_ROLE_PERMISSIONS[roleCode] || []
          : PERMISSION_CATALOG.filter((p) => p.lockedForAdmin).map((p) => p.code);

      const rows = targetCodes
        .map((code) => permIdByCode.get(code))
        .filter((pid): pid is number => typeof pid === 'number')
        .map((permission_id) => ({
          role_id: info.id,
          permission_id,
        }));

      if (rows.length > 0) {
        const result = await prismaClient.rolePermission.createMany({
          data: rows,
          skipDuplicates: true,
        });
        rolePermissionsAdded += result.count ?? 0;
      }
    }
  }

  const summary: RbacBootstrapSummary = {
    rolesSynced: roleMap.size,
    permissionsSynced: permIdByCode.size,
    rolePermissionsAdded,
  };

  logger.info('RBAC bootstrap completed', summary);
  return summary;
}

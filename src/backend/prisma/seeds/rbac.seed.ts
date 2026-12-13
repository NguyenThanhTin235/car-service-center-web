import 'dotenv/config';
import { PrismaClient, RolePortalScope } from '@prisma/client';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_CATALOG,
  SYSTEM_ROLES_CATALOG,
} from '../../src/rbac/permission.catalog';

export async function seedRbac(prismaClient: PrismaClient) {
  // 1. Upsert System Roles (backfilling metadata on existing roles by `name`)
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

  // 2. Upsert Permission Catalog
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

  // 3. Seed default role_permissions idempotently
  for (const [roleCode, info] of roleMap.entries()) {
    if (!info.isAssignable) {
      // Ensure identity-only roles (e.g. TECHNICIAN) never carry system permissions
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
        await prismaClient.rolePermission.createMany({
          data: rows,
          skipDuplicates: true,
        });
      }
    }
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedRbac(prisma)
    .then(async () => {
      console.log('RBAC seed completed successfully.');
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('RBAC seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}

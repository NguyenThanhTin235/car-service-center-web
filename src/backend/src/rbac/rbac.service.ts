import { AuditAction, AuditStatus, RolePortalScope } from '@prisma/client';
import prisma from '../utils/prisma';
import { auditLogService } from '../services/audit-log.service';
import { PERMISSION_CATALOG } from './permission.catalog';
import {
  invalidateRoleUsersAuthCache,
  invalidateUserAuthCache,
  revokeUserSessions,
} from './permission.service';

export class RbacHttpError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class RbacService {
  async listRoles(params: { search?: string; type?: string; status?: string }) {
    const where: {
      is_system?: boolean;
      is_active?: boolean;
      OR?: Array<{
        name?: { contains: string };
        code?: { contains: string };
        display_name?: { contains: string };
        description?: { contains: string };
      }>;
    } = {};
    if (params.type === 'SYSTEM') where.is_system = true;
    if (params.type === 'CUSTOM') where.is_system = false;
    if (params.status === 'ACTIVE') where.is_active = true;
    if (params.status === 'INACTIVE') where.is_active = false;
    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { name: { contains: q } },
        { code: { contains: q } },
        { display_name: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const roles = await prisma.role.findMany({
      where,
      orderBy: [{ is_system: 'desc' }, { id: 'asc' }],
      include: {
        _count: {
          select: {
            users: true,
            permissions: true,
          },
        },
      },
    });

    return roles.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.code || r.name,
      displayName: r.display_name || r.name,
      description: r.description || '',
      portalScope: r.portal_scope,
      isSystem: r.is_system,
      isAssignablePermissions: r.is_assignable_permissions,
      isActive: r.is_active,
      userCount: r._count.users,
      permissionCount: r._count.permissions,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  async getRoleDetail(roleId: number) {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: {
              select: { code: true },
            },
          },
        },
        users: {
          include: {
            user: {
              select: {
                id: true,
                full_name: true,
                email: true,
                phone: true,
                is_active: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new RbacHttpError(404, 'ROLE_NOT_FOUND', 'Không tìm thấy vai trò.');
    }

    return {
      id: role.id,
      name: role.name,
      code: role.code || role.name,
      displayName: role.display_name || role.name,
      description: role.description || '',
      portalScope: role.portal_scope,
      isSystem: role.is_system,
      isAssignablePermissions: role.is_assignable_permissions,
      isActive: role.is_active,
      createdAt: role.created_at,
      updatedAt: role.updated_at,
      permissionCodes: role.permissions.map((rp) => rp.permission.code),
      users: role.users.map((ur) => ({
        id: ur.user.id,
        fullName: ur.user.full_name,
        email: ur.user.email,
        phone: ur.user.phone,
        isActive: ur.user.is_active,
      })),
    };
  }

  async listPermissionCatalog() {
    const dbPerms = await prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { resource: 'asc' }, { id: 'asc' }],
    });

    const metaMap = new Map(PERMISSION_CATALOG.map((p) => [p.code, p]));
    const moduleMap = new Map<
      string,
      {
        module: string;
        moduleLabel: string;
        resources: Map<
          string,
          {
            resource: string;
            resourceLabel: string;
            permissions: Array<{
              id: number;
              code: string;
              action: string;
              name: string;
              description: string;
              isCritical: boolean;
              lockedForAdmin: boolean;
            }>;
          }
        >;
      }
    >();

    for (const p of dbPerms) {
      const meta = metaMap.get(p.code);
      if (!moduleMap.has(p.module)) {
        moduleMap.set(p.module, {
          module: p.module,
          moduleLabel: meta?.moduleLabel || p.module,
          resources: new Map(),
        });
      }
      const modEntry = moduleMap.get(p.module)!;
      if (!modEntry.resources.has(p.resource)) {
        modEntry.resources.set(p.resource, {
          resource: p.resource,
          resourceLabel: meta?.resourceLabel || p.resource,
          permissions: [],
        });
      }
      modEntry.resources.get(p.resource)!.permissions.push({
        id: p.id,
        code: p.code,
        action: p.action,
        name: p.name,
        description: p.description,
        isCritical: p.is_critical,
        lockedForAdmin: p.locked_for_admin,
      });
    }

    return {
      totalPermissions: dbPerms.length,
      modules: Array.from(moduleMap.values()).map((m) => ({
        module: m.module,
        moduleLabel: m.moduleLabel,
        resources: Array.from(m.resources.values()),
      })),
    };
  }

  async createRole(
    input: {
      code: string;
      displayName: string;
      description?: string;
      portalScope?: 'INTERNAL' | 'CUSTOMER' | 'NONE';
      cloneFromRoleId?: number;
    },
    actorId: number
  ) {
    const normalizedCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (!normalizedCode || normalizedCode.length < 2) {
      throw new RbacHttpError(400, 'INVALID_ROLE_CODE', 'Mã vai trò không hợp lệ (ít nhất 2 ký tự A-Z, 0-9, _).');
    }

    const existing = await prisma.role.findFirst({
      where: {
        OR: [{ code: normalizedCode }, { name: normalizedCode }],
      },
    });
    if (existing) {
      throw new RbacHttpError(409, 'ROLE_EXISTS', `Vai trò với mã "${normalizedCode}" đã tồn tại.`);
    }

    const scope: RolePortalScope = (input.portalScope || 'INTERNAL') as RolePortalScope;
    const isAssignable = scope !== 'NONE';

    const created = await prisma.role.create({
      data: {
        name: normalizedCode,
        code: normalizedCode,
        display_name: input.displayName.trim(),
        description: input.description?.trim() || null,
        portal_scope: scope,
        is_system: false,
        is_assignable_permissions: isAssignable,
        is_active: true,
      },
    });

    let clonedCount = 0;
    if (isAssignable && input.cloneFromRoleId) {
      const sourcePerms = await prisma.rolePermission.findMany({
        where: { role_id: input.cloneFromRoleId },
        select: { permission_id: true },
      });
      if (sourcePerms.length > 0) {
        await prisma.rolePermission.createMany({
          data: sourcePerms.map((sp) => ({
            role_id: created.id,
            permission_id: sp.permission_id,
            granted_by_id: actorId,
          })),
          skipDuplicates: true,
        });
        clonedCount = sourcePerms.length;
      }
    }

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.CREATE,
      entityType: 'ROLE',
      entityId: created.id,
      entityKey: created.code || created.name,
      status: AuditStatus.SUCCESS,
      summary: `Tạo vai trò tùy chỉnh "${created.display_name}" (${created.code})`,
      afterData: {
        code: created.code,
        displayName: created.display_name,
        portalScope: created.portal_scope,
        clonedPermissionCount: clonedCount,
      },
    });

    return this.getRoleDetail(created.id);
  }

  async updateRole(
    roleId: number,
    input: { displayName?: string; description?: string },
    actorId: number
  ) {
    const existing = await prisma.role.findUnique({ where: { id: roleId } });
    if (!existing) {
      throw new RbacHttpError(404, 'ROLE_NOT_FOUND', 'Không tìm thấy vai trò.');
    }

    const updated = await prisma.role.update({
      where: { id: roleId },
      data: {
        display_name: input.displayName?.trim() || existing.display_name,
        description:
          input.description !== undefined ? input.description.trim() : existing.description,
      },
    });

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.UPDATE,
      entityType: 'ROLE',
      entityId: updated.id,
      entityKey: updated.code || updated.name,
      status: AuditStatus.SUCCESS,
      summary: `Cập nhật thông tin vai trò "${updated.display_name || updated.name}"`,
      beforeData: {
        displayName: existing.display_name,
        description: existing.description,
      },
      afterData: {
        displayName: updated.display_name,
        description: updated.description,
      },
    });

    return this.getRoleDetail(updated.id);
  }

  async toggleRoleStatus(roleId: number, isActive: boolean, actorId: number) {
    const existing = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        users: {
          include: { user: { select: { is_active: true } } },
        },
      },
    });
    if (!existing) {
      throw new RbacHttpError(404, 'ROLE_NOT_FOUND', 'Không tìm thấy vai trò.');
    }

    if (!isActive) {
      if ((existing.code || existing.name).toUpperCase() === 'ADMIN') {
        throw new RbacHttpError(400, 'CANNOT_DISABLE_ADMIN_ROLE', 'Không thể vô hiệu hóa vai trò Quản trị viên (ADMIN).');
      }
      const activeUsersCount = existing.users.filter((u) => u.user.is_active).length;
      if (activeUsersCount > 0) {
        throw new RbacHttpError(
          400,
          'ROLE_IN_USE',
          `Không thể vô hiệu hóa vai trò đang có ${activeUsersCount} tài khoản hoạt động sử dụng.`
        );
      }
    }

    const updated = await prisma.role.update({
      where: { id: roleId },
      data: { is_active: isActive },
    });

    await invalidateRoleUsersAuthCache(roleId);

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'ROLE',
      entityId: updated.id,
      entityKey: updated.code || updated.name,
      status: AuditStatus.SUCCESS,
      summary: `${isActive ? 'Kích hoạt' : 'Vô hiệu hóa'} vai trò "${updated.display_name || updated.name}"`,
      beforeData: { isActive: existing.is_active },
      afterData: { isActive: updated.is_active },
    });

    return { id: updated.id, isActive: updated.is_active };
  }

  async deleteRole(roleId: number, actorId: number) {
    const existing = await prisma.role.findUnique({
      where: { id: roleId },
      include: { _count: { select: { users: true } } },
    });
    if (!existing) {
      throw new RbacHttpError(404, 'ROLE_NOT_FOUND', 'Không tìm thấy vai trò.');
    }
    if (existing.is_system) {
      throw new RbacHttpError(400, 'CANNOT_DELETE_SYSTEM_ROLE', 'Không thể xóa vai trò mặc định của hệ thống.');
    }
    if (existing._count.users > 0) {
      throw new RbacHttpError(
        400,
        'ROLE_IN_USE',
        `Không thể xóa vai trò đang được gán cho ${existing._count.users} tài khoản.`
      );
    }

    await prisma.role.delete({ where: { id: roleId } });

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.DELETE,
      entityType: 'ROLE',
      entityId: existing.id,
      entityKey: existing.code || existing.name,
      status: AuditStatus.SUCCESS,
      summary: `Xóa vai trò tùy chỉnh "${existing.display_name || existing.name}"`,
      beforeData: { code: existing.code, displayName: existing.display_name },
    });

    return { deletedId: roleId };
  }

  async updateRolePermissions(roleId: number, permissionCodes: string[], actorId: number) {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: { select: { id: true, code: true, locked_for_admin: true } },
          },
        },
      },
    });
    if (!role) {
      throw new RbacHttpError(404, 'ROLE_NOT_FOUND', 'Không tìm thấy vai trò.');
    }
    if (!role.is_assignable_permissions || role.portal_scope === 'NONE') {
      throw new RbacHttpError(
        400,
        'IDENTITY_ONLY_ROLE',
        'Vai trò chỉ dùng để định danh (như Kỹ thuật viên), không hỗ trợ phân quyền hệ thống.'
      );
    }

    const uniqueCodes = Array.from(new Set(permissionCodes.map((c) => c.trim()).filter(Boolean)));
    const dbPermissions = await prisma.permission.findMany({
      where: { code: { in: uniqueCodes } },
      select: { id: true, code: true },
    });
    if (dbPermissions.length !== uniqueCodes.length) {
      const foundSet = new Set(dbPermissions.map((p) => p.code));
      const invalid = uniqueCodes.filter((c) => !foundSet.has(c));
      throw new RbacHttpError(400, 'INVALID_PERMISSION_CODES', `Mã quyền không hợp lệ: ${invalid.join(', ')}`);
    }

    const isAdminRole = (role.code || role.name).toUpperCase() === 'ADMIN';
    if (isAdminRole) {
      const lockedPerms = await prisma.permission.findMany({
        where: { locked_for_admin: true },
        select: { code: true },
      });
      const nextSet = new Set(uniqueCodes);
      const missingLocked = lockedPerms.filter((p) => !nextSet.has(p.code)).map((p) => p.code);
      if (missingLocked.length > 0) {
        throw new RbacHttpError(
          400,
          'CANNOT_REVOKE_ADMIN_CORE_PERMS',
          `Không thể thu hồi quyền cốt lõi khỏi vai trò Quản trị viên: ${missingLocked.join(', ')}`
        );
      }
    }

    const prevCodes = role.permissions.map((rp) => rp.permission.code);
    const prevSet = new Set(prevCodes);
    const nextSet = new Set(uniqueCodes);
    const added = uniqueCodes.filter((c) => !prevSet.has(c));
    const removed = prevCodes.filter((c) => !nextSet.has(c));

    await prisma.$transaction(async (tx) => {
      if (removed.length > 0) {
        const removeIds = role.permissions
          .filter((rp) => removed.includes(rp.permission.code))
          .map((rp) => rp.permission.id);
        await tx.rolePermission.deleteMany({
          where: { role_id: roleId, permission_id: { in: removeIds } },
        });
      }
      if (added.length > 0) {
        const addIds = dbPermissions.filter((p) => added.includes(p.code)).map((p) => p.id);
        await tx.rolePermission.createMany({
          data: addIds.map((permission_id) => ({
            role_id: roleId,
            permission_id,
            granted_by_id: actorId,
          })),
          skipDuplicates: true,
        });
      }
    });

    await invalidateRoleUsersAuthCache(roleId);

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.PERMISSION_CHANGE,
      entityType: 'ROLE_PERMISSION',
      entityId: roleId,
      entityKey: role.code || role.name,
      status: AuditStatus.SUCCESS,
      summary: `Cập nhật phân quyền cho vai trò "${role.display_name || role.name}" (+${added.length}, -${removed.length})`,
      beforeData: { total: prevCodes.length, permissions: prevCodes },
      afterData: { total: uniqueCodes.length, added, removed },
    });

    return this.getRoleDetail(roleId);
  }

  async assignUserToRole(roleId: number, userId: number, actorId: number) {
    const [role, user] = await Promise.all([
      prisma.role.findUnique({ where: { id: roleId } }),
      prisma.user.findUnique({
        where: { id: userId },
        include: { roles: { include: { role: true } } },
      }),
    ]);

    if (!role || !role.is_active) {
      throw new RbacHttpError(400, 'ROLE_UNAVAILABLE', 'Vai trò không tồn tại hoặc đang bị vô hiệu hóa.');
    }
    if (!user || !user.is_active) {
      throw new RbacHttpError(400, 'USER_UNAVAILABLE', 'Tài khoản không tồn tại hoặc đang bị khóa.');
    }

    const existingScopes = user.roles.map((ur) => ur.role.portal_scope);
    if (
      (role.portal_scope === 'CUSTOMER' && existingScopes.some((s) => s === 'INTERNAL')) ||
      (role.portal_scope === 'INTERNAL' && existingScopes.some((s) => s === 'CUSTOMER'))
    ) {
      throw new RbacHttpError(
        400,
        'INCOMPATIBLE_PORTAL_ROLE',
        'Không thể gán chung vai trò Khách hàng và vai trò Nội bộ cho cùng một tài khoản.'
      );
    }

    const prevRoles = user.roles.map((ur) => ur.role.name);
    await prisma.userRole.upsert({
      where: { user_id_role_id: { user_id: userId, role_id: roleId } },
      update: {},
      create: { user_id: userId, role_id: roleId },
    });

    await invalidateUserAuthCache(userId);

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.PERMISSION_CHANGE,
      entityType: 'USER_ROLE',
      entityId: userId,
      entityKey: user.email,
      status: AuditStatus.SUCCESS,
      summary: `Gán vai trò "${role.display_name || role.name}" cho tài khoản ${user.email}`,
      beforeData: { roles: prevRoles },
      afterData: { roles: Array.from(new Set([...prevRoles, role.name])) },
    });

    return this.getRoleDetail(roleId);
  }

  async removeUserFromRole(roleId: number, userId: number, actorId: number) {
    const [role, user] = await Promise.all([
      prisma.role.findUnique({ where: { id: roleId } }),
      prisma.user.findUnique({
        where: { id: userId },
        include: { roles: { include: { role: true } } },
      }),
    ]);

    if (!role || !user) {
      throw new RbacHttpError(404, 'NOT_FOUND', 'Không tìm thấy vai trò hoặc tài khoản.');
    }

    const isAdminRole = (role.code || role.name).toUpperCase() === 'ADMIN';
    if (isAdminRole) {
      if (userId === actorId) {
        throw new RbacHttpError(400, 'CANNOT_SELF_REVOKE_ADMIN', 'Không thể tự thu hồi vai trò Quản trị viên của chính mình.');
      }
      const activeAdmins = await prisma.userRole.count({
        where: {
          role_id: roleId,
          user: { is_active: true },
        },
      });
      if (activeAdmins <= 1) {
        throw new RbacHttpError(400, 'LAST_ADMIN_PROTECTED', 'Không thể thu hồi vai trò của Quản trị viên hoạt động cuối cùng.');
      }
    }

    const prevRoles = user.roles.map((ur) => ur.role.name);
    await prisma.userRole.deleteMany({
      where: { user_id: userId, role_id: roleId },
    });

    if (isAdminRole) {
      await revokeUserSessions(userId);
    } else {
      await invalidateUserAuthCache(userId);
    }

    void auditLogService.recordSafe({
      userId: actorId,
      module: 'USER_RBAC',
      action: AuditAction.PERMISSION_CHANGE,
      entityType: 'USER_ROLE',
      entityId: userId,
      entityKey: user.email,
      status: AuditStatus.SUCCESS,
      summary: `Thu hồi vai trò "${role.display_name || role.name}" khỏi tài khoản ${user.email}`,
      beforeData: { roles: prevRoles },
      afterData: { roles: prevRoles.filter((r) => r !== role.name) },
    });

    return this.getRoleDetail(roleId);
  }
}

export const rbacService = new RbacService();

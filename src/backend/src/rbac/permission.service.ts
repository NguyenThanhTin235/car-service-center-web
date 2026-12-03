import prisma from '../utils/prisma';
import * as redisUtil from '../utils/redis.util';
import { TOKEN_INVALID_BEFORE_KEY, USER_AUTH_CACHE_KEY } from '../constants/auth-cache.constant';

export interface ResolvedUserAuthz {
  isActive: boolean;
  roles: string[];
  permissions?: string[];
  portalScopes: string[];
}

export async function resolveUserAuthz(userId: number): Promise<ResolvedUserAuthz | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      is_active: true,
      roles: {
        select: {
          role: {
            select: {
              name: true,
              code: true,
              portal_scope: true,
              is_active: true,
              is_assignable_permissions: true,
              permissions: {
                select: {
                  permission: {
                    select: { code: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user) return null;

  const activeRoles = (user.roles || [])
    .map((ur: any) => ur.role)
    .filter((r: any) => r && r.is_active !== false);

  const roles = activeRoles.map((r: any) => r.name);
  const portalScopes = Array.from(
    new Set(
      activeRoles.map((r: any) => {
        if (typeof r.portal_scope === 'string' && r.portal_scope.length > 0) {
          return r.portal_scope;
        }
        const upper = String(r.name || '').toUpperCase().trim();
        if (['ADMIN', 'MANAGER', 'DESK STAFF', 'DESK_STAFF', 'SA', 'SERVICE_ADVISOR', 'STAFF'].includes(upper)) {
          return 'INTERNAL';
        }
        if (upper === 'TECHNICIAN') return 'NONE';
        return 'CUSTOMER';
      })
    )
  );

  const hasPermissionRelations = activeRoles.some((r: any) => Array.isArray(r.permissions));
  let permissions: string[] | undefined;
  if (hasPermissionRelations) {
    const permSet = new Set<string>();
    for (const r of activeRoles) {
      if (r.is_assignable_permissions === false) continue;
      for (const rp of r.permissions || []) {
        const code = rp?.permission?.code;
        if (typeof code === 'string' && code.length > 0) {
          permSet.add(code);
        }
      }
    }
    permissions = Array.from(permSet);
  }

  return {
    isActive: user.is_active,
    roles,
    permissions,
    portalScopes,
  };
}

export async function invalidateUserAuthCache(userId: number): Promise<void> {
  if (typeof redisUtil.deleteCache === 'function') {
    await redisUtil.deleteCache(USER_AUTH_CACHE_KEY(userId)).catch(() => {});
  }
}

export async function invalidateRoleUsersAuthCache(roleId: number): Promise<void> {
  const mappings = await prisma.userRole.findMany({
    where: { role_id: roleId },
    select: { user_id: true },
  });
  await Promise.all(mappings.map((m) => invalidateUserAuthCache(m.user_id)));
}

export async function revokeUserSessions(userId: number): Promise<void> {
  await invalidateUserAuthCache(userId);
  if (typeof redisUtil.setCache === 'function') {
    await redisUtil
      .setCache(TOKEN_INVALID_BEFORE_KEY(userId), String(Math.floor(Date.now() / 1000)), 7 * 24 * 3600)
      .catch(() => {});
  }
}

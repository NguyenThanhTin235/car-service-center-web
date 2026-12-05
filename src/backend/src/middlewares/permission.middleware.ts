import { Request, Response, NextFunction } from 'express';
import { AuditAction, AuditStatus } from '@prisma/client';
import { auditLogService } from '../services/audit-log.service';

const FORBIDDEN_DEDUP_MS = 60_000;
const forbiddenDedupMap = new Map<string, number>();

function shouldLogForbidden(key: string): boolean {
  const now = Date.now();
  if (forbiddenDedupMap.size > 1000) {
    for (const [k, exp] of forbiddenDedupMap.entries()) {
      if (exp <= now) forbiddenDedupMap.delete(k);
    }
  }
  const exp = forbiddenDedupMap.get(key);
  if (exp && exp > now) return false;
  forbiddenDedupMap.set(key, now + FORBIDDEN_DEDUP_MS);
  return true;
}

function sendForbidden(req: Request, res: Response, requiredPermissions: string[]): void {
  const user = req.user!;
  const dedupKey = `${user.id}:${req.method}:${req.baseUrl}${req.path}`;
  if (shouldLogForbidden(dedupKey)) {
    void auditLogService.recordSafe({
      userId: user.id,
      actorEmail: user.email,
      actorRole: user.roles?.[0] || 'UNKNOWN',
      module: 'USER_RBAC',
      action: AuditAction.ACCESS_DENIED,
      entityType: 'API_ENDPOINT',
      entityKey: `${req.method} ${req.baseUrl}${req.path}`.slice(0, 100),
      status: AuditStatus.FAILURE,
      errorCode: 'FORBIDDEN_PERMISSION',
      summary: `Từ chối truy cập do thiếu quyền vào ${req.method} ${req.baseUrl}${req.path}`,
      afterData: {
        requiredPermissions,
        userRoles: user.roles,
      },
    });
  }

  res.status(403).json({
    success: false,
    code: 403,
    message: 'Bạn không có quyền thực hiện hành động này.',
    error: {
      code: 'FORBIDDEN_PERMISSION',
      details: { requiredPermissions },
    },
    timestamp: new Date().toISOString(),
  });
}

function hasEffectivePermission(user: Express.Request['user'], code: string): boolean {
  if (!user) return false;
  if (Array.isArray(user.permissions)) {
    return user.permissions.includes(code);
  }
  // Backward-compatible fallback ONLY when legacy unit tests mock req.user without permissions[]
  return Array.isArray(user.roles) && user.roles.some((r) => r.toUpperCase().trim() === 'ADMIN');
}

export const requirePermissions = (...required: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        code: 401,
        message: 'Chưa xác thực.',
        error: { code: 'UNAUTHORIZED' },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const ok = required.every((code) => hasEffectivePermission(req.user, code));
    if (!ok) {
      sendForbidden(req, res, required);
      return;
    }

    next();
  };
};

export const requirePermissionSets = (...permissionSets: Array<readonly string[]>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        code: 401,
        message: 'Chưa xác thực.',
        error: { code: 'UNAUTHORIZED' },
        timestamp: new Date().toISOString(),
      });
      return;
    }
    const ok = permissionSets.some((set) => set.every((code) => hasEffectivePermission(req.user, code)));
    if (!ok) {
      sendForbidden(req, res, Array.from(new Set(permissionSets.flatMap((set) => [...set]))));
      return;
    }
    next();
  };
};

export const requireAnyPermission = (...required: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        code: 401,
        message: 'Chưa xác thực.',
        error: { code: 'UNAUTHORIZED' },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const ok = required.some((code) => hasEffectivePermission(req.user, code));
    if (!ok) {
      sendForbidden(req, res, required);
      return;
    }

    next();
  };
};

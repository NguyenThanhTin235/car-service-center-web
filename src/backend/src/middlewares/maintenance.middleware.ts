import { NextFunction, Request, Response } from 'express';
import { systemConfigService } from '../services/system-config.service';
import { verifyAccessToken } from '../utils/jwt.util';
import { resolvePortalFromHeaders } from '../utils/cors.util';

const STAFF_ROLES = new Set([
  'ADMIN',
  'MANAGER',
  'SA',
  'ADVISOR',
  'DESK STAFF',
  'STAFF',
  'SERVICE_ADVISOR',
  'TECHNICIAN',
]);

const ALWAYS_ALLOWED_PREFIXES = [
  '/health',
  '/api/public/system-status',
  '/api/public/web-vitals',
  '/api/payments/sepay/ipn',
  '/api/system-config',
  '/api/system-catalogs',
  '/api/catalogs',
  '/api/dashboard',
  '/api/reports',
  '/api/users',
  '/api/employees',
];

function extractBearerOrStaffToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies?.staff_jwt) {
    return String(req.cookies.staff_jwt);
  }
  return null;
}

export async function maintenanceGuard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const path = req.path || '/';

  if (path === '/' || ALWAYS_ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    next();
    return;
  }

  if (path === '/api/auth/logout') {
    next();
    return;
  }

  const portal = resolvePortalFromHeaders({
    headerPortal: req.headers['x-portal'],
    origin: req.headers.origin,
    referer: req.headers.referer,
  });

  if (path.startsWith('/api/auth') && portal === 'internal') {
    next();
    return;
  }

  try {
    const runtime = await systemConfigService.getMaintenanceRuntime();
    if (!runtime.isEffectiveMaintenance) {
      next();
      return;
    }

    if (portal === 'internal') {
      const token = extractBearerOrStaffToken(req);
      if (token) {
        try {
          const payload = verifyAccessToken(token);
          const hasStaffRole =
            Array.isArray(payload.roles) &&
            payload.roles.some((r) => STAFF_ROLES.has(String(r).toUpperCase()));
          if (hasStaffRole) {
            next();
            return;
          }
        } catch {
          // Invalid token falls through to 503 if not internal staff
        }
      }
    } else {
      const token = extractBearerOrStaffToken(req);
      if (token) {
        try {
          const payload = verifyAccessToken(token);
          const hasStaffRole =
            Array.isArray(payload.roles) &&
            payload.roles.some((r) => STAFF_ROLES.has(String(r).toUpperCase()));
          if (hasStaffRole) {
            next();
            return;
          }
        } catch {
          // Invalid token falls through
        }
      }
    }

    res.status(503).json({
      success: false,
      code: 503,
      message: runtime.config.title || 'Hệ thống đang bảo trì. Vui lòng quay lại sau.',
      error: {
        code: 'SYSTEM_MAINTENANCE',
        details: {
          title: runtime.config.title,
          message: runtime.config.message,
          estimatedEndAt: runtime.config.estimatedEndAt,
          supportHotline: runtime.config.supportHotline,
          supportEmail: runtime.config.supportEmail,
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch {
    next();
  }
}

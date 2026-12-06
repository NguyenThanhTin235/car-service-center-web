import { Request, Response, NextFunction } from 'express';
import { runWithRequestContext } from '../utils/request-context.util';
import { stripControlChars } from '../utils/audit-sanitizer.util';

export function normalizeIpAddress(rawIp: string | undefined): string | undefined {
  if (!rawIp || typeof rawIp !== 'string') return undefined;
  let ip = rawIp.trim();
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  return ip.slice(0, 45) || undefined;
}

export function sanitizeUserAgent(rawUa: string | string[] | undefined): string | undefined {
  const value = Array.isArray(rawUa) ? rawUa[0] : rawUa;
  if (!value || typeof value !== 'string') return undefined;
  const cleaned = stripControlChars(value).trim();
  return cleaned ? cleaned.slice(0, 500) : undefined;
}

export const requestContextMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const requestId = (req as Request & { requestId?: string }).requestId;
  const ipAddress = normalizeIpAddress(req.ip || req.socket?.remoteAddress);
  const userAgent = sanitizeUserAgent(req.headers['user-agent']);

  runWithRequestContext(
    {
      requestId,
      ipAddress,
      userAgent,
    },
    () => next()
  );
};

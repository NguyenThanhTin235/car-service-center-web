import { Request, Response } from 'express';
import Joi from 'joi';

export function sendApiSuccess<T>(
  res: Response,
  data: T,
  message: string,
  code = 200,
  meta?: Record<string, unknown>
): void {
  res.status(code).json({
    success: true,
    code,
    message,
    data,
    ...(meta !== undefined ? { meta } : {}),
    timestamp: Math.floor(Date.now() / 1000),
  });
}

export function sendApiError(
  res: Response,
  message: string,
  code = 500,
  errors?: Record<string, string> | string[]
): void {
  res.status(code).json({
    success: false,
    code,
    message,
    ...(errors ? { errors } : {}),
    data: null,
    timestamp: Math.floor(Date.now() / 1000),
  });
}

export function getHttpError(
  error: unknown,
  fallbackMessage: string
): { statusCode: number; message: string } {
  const errObj = error as { statusCode?: number; message?: string } | null | undefined;
  return {
    statusCode: typeof errObj?.statusCode === 'number' ? errObj.statusCode : 500,
    message: errObj?.message || fallbackMessage,
  };
}

export function createHttpError(message: string, statusCode = 400): Error & { statusCode: number } {
  return Object.assign(new Error(message), { statusCode });
}

export const INVOICE_WORK_ORDER_INCLUDE = {
  work_order: {
    include: { customer: true, vehicle: true, advisor: true },
  },
};

export function safeInvalidateCatalogCache(redisModule: unknown): void {
  try {
    const mod = redisModule as { deleteCacheByPrefix?: (prefix: string) => Promise<void> } | null | undefined;
    if (mod && Object.prototype.hasOwnProperty.call(mod, 'deleteCacheByPrefix') && typeof mod.deleteCacheByPrefix === 'function') {
      void mod.deleteCacheByPrefix('catalog:').catch(() => {});
    }
  } catch {
    // Ignore when mocked without deleteCacheByPrefix
  }
}

export function extractJoiErrors(error: Joi.ValidationError): Record<string, string> {
  const errors: Record<string, string> = {};
  error.details.forEach((detail) => {
    const key = detail.path.join('.');
    errors[key] = detail.message;
  });
  return errors;
}

export function extractRequestUser(req: Request): { userId: number; userRoles: string[] } {
  const user = req.user as
    | { id?: number; roles?: Array<string | { name?: string; role?: { name?: string } }> }
    | undefined;
  const userRoles = (user?.roles || [])
    .map((r) => (typeof r === 'string' ? r : r.role?.name || r.name || ''))
    .filter(Boolean);
  return {
    userId: user?.id ?? 0,
    userRoles,
  };
}

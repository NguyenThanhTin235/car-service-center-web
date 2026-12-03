import { Request, Response, NextFunction } from 'express';
import { getRequestContext } from '../utils/request-context.util';
import { normalizeRoutePattern, recordHttpMetric } from '../monitoring/collectors/http-metrics.collector';
import { recordAppError } from '../monitoring/collectors/runtime.collector';

export const httpMetricsMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.path === '/health' || req.path === '/health/live' || req.path === '/health/ready') {
    next();
    return;
  }

  const startNs = process.hrtime.bigint();
  let recorded = false;

  const finalize = (timedOut: boolean) => {
    if (recorded) return;
    recorded = true;

    const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const ctx = getRequestContext();
    const route = normalizeRoutePattern(req);
    const statusCode = timedOut && !res.writableEnded ? 504 : res.statusCode;

    recordHttpMetric({
      method: req.method,
      route,
      statusCode,
      durationMs: elapsedMs,
      timedOut,
      dbMs: ctx?.dbDurationMs,
      externalMs: ctx?.externalDurationMs,
      dbQueryCount: ctx?.dbQueryCount,
      requestId: ctx?.requestId || (req as Request & { requestId?: string }).requestId,
      ipAddress: ctx?.ipAddress,
    });

    if (statusCode >= 500) {
      recordAppError({
        module: route.split('/')[2]?.toUpperCase() || 'API',
        errorCode: timedOut ? 'REQUEST_TIMEOUT' : `HTTP_${statusCode}`,
        message: `${req.method} ${route} returned ${statusCode}`,
        statusCode,
        requestId: ctx?.requestId,
      });
    }
  };

  res.on('finish', () => finalize(false));
  res.on('close', () => {
    if (!res.writableEnded) {
      finalize(true);
    }
  });

  next();
};

import { Request, Response } from 'express';
import { monitoringService } from './monitoring.service';
import {
  alertsQuerySchema,
  apiPerfQuerySchema,
  infraLogsQuerySchema,
  infraMetricsQuerySchema,
  runtimeWindowQuerySchema,
} from './monitoring.dto';

const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: number, bucket: string, maxPerMin: number): boolean {
  const key = `${userId}:${bucket}`;
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMin) return false;
  entry.count += 1;
  return true;
}

function sendOk(res: Response, message: string, data: unknown) {
  res.status(200).json({
    success: true,
    code: 200,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

function sendErr(
  res: Response,
  statusCode: number,
  errorCode: string,
  message: string,
  details?: unknown
) {
  res.status(statusCode).json({
    success: false,
    code: statusCode,
    message,
    error: {
      code: errorCode,
      ...(details !== undefined ? { details } : {}),
    },
    timestamp: new Date().toISOString(),
  });
}

export class MonitoringController {
  async overview(req: Request, res: Response): Promise<void> {
    if (!checkRateLimit(req.user?.id || 0, 'general', 60)) {
      sendErr(res, 429, 'RATE_LIMIT_EXCEEDED', 'Quá nhiều yêu cầu giám sát, vui lòng thử lại sau.');
      return;
    }
    try {
      const data = await monitoringService.getOverview();
      sendOk(res, 'Tải tổng quan giám sát hệ thống thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'MONITORING_OVERVIEW_ERROR', err instanceof Error ? err.message : 'Lỗi tải tổng quan giám sát.');
    }
  }

  async infraMetrics(req: Request, res: Response): Promise<void> {
    if (!checkRateLimit(req.user?.id || 0, 'general', 60)) {
      sendErr(res, 429, 'RATE_LIMIT_EXCEEDED', 'Quá nhiều yêu cầu giám sát.');
      return;
    }
    const { error, value } = infraMetricsQuerySchema.validate(req.query, { stripUnknown: true });
    if (error) {
      sendErr(res, 400, 'VALIDATION_ERROR', 'Tham số truy vấn metrics không hợp lệ.');
      return;
    }
    try {
      const data = await monitoringService.getInfraMetrics(value.range);
      sendOk(res, 'Tải metrics hạ tầng thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'INFRA_METRICS_ERROR', err instanceof Error ? err.message : 'Lỗi tải metrics hạ tầng.');
    }
  }

  async infraLogs(req: Request, res: Response): Promise<void> {
    if (!checkRateLimit(req.user?.id || 0, 'logs', 15)) {
      sendErr(res, 429, 'LOG_RATE_LIMIT_EXCEEDED', 'Giới hạn 15 lần truy vấn CloudWatch Logs mỗi phút.');
      return;
    }
    const { error, value } = infraLogsQuerySchema.validate(req.query, { stripUnknown: true });
    if (error) {
      sendErr(
        res,
        400,
        'VALIDATION_ERROR',
        'Tham số truy vấn CloudWatch Logs không hợp lệ.',
        error.details.map((d) => d.message)
      );
      return;
    }
    try {
      const data = await monitoringService.queryInfraLogs({
        group: value.group,
        stream: value.stream || undefined,
        keyword: value.keyword || undefined,
        level: value.level || undefined,
        fromDate: value.fromDate ? new Date(value.fromDate) : undefined,
        toDate: value.toDate ? new Date(value.toDate) : undefined,
        nextToken: value.nextToken || undefined,
        limit: value.limit,
        actorId: req.user?.id,
      });
      sendOk(res, 'Truy vấn CloudWatch Logs thành công', data);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      sendErr(
        res,
        e?.statusCode || 500,
        e?.code || 'INFRA_LOGS_ERROR',
        e?.message || 'Lỗi truy vấn CloudWatch Logs.'
      );
    }
  }

  async infraCost(req: Request, res: Response): Promise<void> {
    if (!checkRateLimit(req.user?.id || 0, 'general', 60)) {
      sendErr(res, 429, 'RATE_LIMIT_EXCEEDED', 'Quá nhiều yêu cầu giám sát.');
      return;
    }
    try {
      const data = await monitoringService.getInfraCost();
      sendOk(res, 'Tải thông tin ngân sách AWS thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'INFRA_COST_ERROR', err instanceof Error ? err.message : 'Lỗi tải thông tin ngân sách AWS.');
    }
  }

  async application(req: Request, res: Response): Promise<void> {
    const { error, value } = runtimeWindowQuerySchema.validate(req.query, { stripUnknown: true });
    if (error) {
      sendErr(res, 400, 'VALIDATION_ERROR', 'Tham số window không hợp lệ.');
      return;
    }
    try {
      const data = await monitoringService.getApplicationHealth(value.window);
      sendOk(res, 'Tải thông số ứng dụng & Node.js runtime thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'APP_MONITORING_ERROR', err instanceof Error ? err.message : 'Lỗi tải thông số ứng dụng.');
    }
  }

  async apiPerformance(req: Request, res: Response): Promise<void> {
    const { error, value } = apiPerfQuerySchema.validate(req.query, { stripUnknown: true });
    if (error) {
      sendErr(res, 400, 'VALIDATION_ERROR', 'Tham số hiệu suất API không hợp lệ.');
      return;
    }
    try {
      const data = await monitoringService.getApiPerformance(value.window, value.sortBy);
      sendOk(res, 'Tải hiệu suất API thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'API_PERF_ERROR', err instanceof Error ? err.message : 'Lỗi tải hiệu suất API.');
    }
  }

  async integrations(_req: Request, res: Response): Promise<void> {
    try {
      const data = await monitoringService.getIntegrations();
      sendOk(res, 'Tải trạng thái CSDL & dịch vụ tích hợp thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'INTEGRATIONS_MONITORING_ERROR', err instanceof Error ? err.message : 'Lỗi tải trạng thái tích hợp.');
    }
  }

  async businessHealth(_req: Request, res: Response): Promise<void> {
    try {
      const data = await monitoringService.getBusinessHealth();
      sendOk(res, 'Tải giám sát bất thường nghiệp vụ thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'BUSINESS_HEALTH_ERROR', err instanceof Error ? err.message : 'Lỗi tải giám sát nghiệp vụ.');
    }
  }

  async securityAvailability(_req: Request, res: Response): Promise<void> {
    try {
      const data = await monitoringService.getSecurityAndAvailability();
      sendOk(res, 'Tải giám sát bảo mật & tính sẵn sàng thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'SECURITY_MONITORING_ERROR', err instanceof Error ? err.message : 'Lỗi tải giám sát bảo mật.');
    }
  }

  async alerts(req: Request, res: Response): Promise<void> {
    const { error, value } = alertsQuerySchema.validate(req.query, { stripUnknown: true });
    if (error) {
      sendErr(res, 400, 'VALIDATION_ERROR', 'Tham số lọc cảnh báo không hợp lệ.');
      return;
    }
    try {
      const data = await monitoringService.getAlerts(value.status);
      sendOk(res, 'Tải danh sách cảnh báo hệ thống thành công', data);
    } catch (err: unknown) {
      sendErr(res, 500, 'ALERTS_MONITORING_ERROR', err instanceof Error ? err.message : 'Lỗi tải danh sách cảnh báo.');
    }
  }
}

export const monitoringController = new MonitoringController();

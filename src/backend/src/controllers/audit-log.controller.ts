import { Request, Response } from 'express';
import { AuditAction, AuditStatus } from '@prisma/client';
import { auditLogService } from '../services/audit-log.service';
import {
  auditLogIdParamSchema,
  exportAuditLogsQuerySchema,
  listAuditLogsQuerySchema,
} from '../dtos/audit-log.dto';

const EXPORT_RATE_LIMIT_WINDOW_MS = 60_000;
const EXPORT_MAX_PER_WINDOW = 5;
const exportRateMap = new Map<number, { count: number; resetAt: number }>();

function checkExportRateLimit(userId: number): boolean {
  const now = Date.now();
  const entry = exportRateMap.get(userId);
  if (!entry || entry.resetAt <= now) {
    exportRateMap.set(userId, { count: 1, resetAt: now + EXPORT_RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= EXPORT_MAX_PER_WINDOW) {
    return false;
  }
  entry.count += 1;
  return true;
}

function sendError(
  res: Response,
  statusCode: number,
  errorCode: string,
  message: string,
  details?: unknown
): void {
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

function normalizeFilterQuery(value: Record<string, string | undefined>) {
  return {
    ...value,
    search: value.search || undefined,
    module: value.module || undefined,
    action: value.action as AuditAction | undefined,
    actorRole: value.actorRole || undefined,
    entityType: value.entityType || undefined,
    status: value.status as AuditStatus | undefined,
    requestId: value.requestId || undefined,
    fromDate: value.fromDate ? new Date(value.fromDate) : undefined,
    toDate: value.toDate ? new Date(value.toDate) : undefined,
  };
}

export class AuditLogController {
  async list(req: Request, res: Response): Promise<void> {
    const { error, value } = listAuditLogsQuerySchema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Tham số lọc nhật ký không hợp lệ.',
        error.details.map((d) => d.message)
      );
      return;
    }

    try {
      const result = await auditLogService.listAuditLogs(normalizeFilterQuery(value));
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải danh sách nhật ký hệ thống thành công',
        data: result.items,
        meta: result.meta,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      const statusCode = e?.statusCode || 500;
      sendError(
        res,
        statusCode,
        e?.code || 'AUDIT_LOG_LIST_ERROR',
        e?.message || 'Không thể tải danh sách nhật ký hệ thống.'
      );
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    const { error, value } = auditLogIdParamSchema.validate(req.params, {
      stripUnknown: true,
    });

    if (error) {
      sendError(res, 400, 'INVALID_AUDIT_LOG_ID', 'Mã nhật ký không hợp lệ.');
      return;
    }

    try {
      const data = await auditLogService.getAuditLogById(value.id);
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải chi tiết nhật ký hệ thống thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      const statusCode = e?.statusCode || 500;
      sendError(
        res,
        statusCode,
        e?.code || 'AUDIT_LOG_READ_ERROR',
        e?.message || 'Không thể tải chi tiết nhật ký hệ thống.'
      );
    }
  }

  async meta(_req: Request, res: Response): Promise<void> {
    try {
      const data = await auditLogService.getMeta();
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải thông tin danh mục nhật ký thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh mục bộ lọc nhật ký.';
      sendError(
        res,
        500,
        'AUDIT_LOG_META_ERROR',
        msg
      );
    }
  }

  async exportCsv(req: Request, res: Response): Promise<void> {
    const userId = req.user?.id || 0;
    if (!checkExportRateLimit(userId)) {
      sendError(
        res,
        429,
        'EXPORT_RATE_LIMIT_EXCEEDED',
        'Bạn đã xuất dữ liệu quá nhiều lần. Vui lòng thử lại sau 1 phút.'
      );
      return;
    }

    const { error, value } = exportAuditLogsQuerySchema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Tham số xuất nhật ký không hợp lệ.',
        error.details.map((d) => d.message)
      );
      return;
    }

    try {
      const normalized = normalizeFilterQuery(value);
      if (value.format === 'json') {
        const data = await auditLogService.exportAuditLogsJson(normalized);
        res.status(200).json({
          success: true,
          code: 200,
          message: 'Trích xuất dữ liệu nhật ký hệ thống thành công',
          data,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { csv, rowCount, truncated } = await auditLogService.exportAuditLogsCsv(normalized);

      const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="audit-logs-${dateStamp}.csv"`
      );
      res.setHeader('X-Export-Row-Count', String(rowCount));
      res.setHeader('X-Export-Truncated', String(truncated));
      res.status(200).send(csv);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      const statusCode = e?.statusCode || 500;
      sendError(
        res,
        statusCode,
        e?.code || 'AUDIT_LOG_EXPORT_ERROR',
        e?.message || 'Không thể xuất nhật ký hệ thống.'
      );
    }
  }
}

export const auditLogController = new AuditLogController();

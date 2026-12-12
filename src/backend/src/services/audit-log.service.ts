import { AuditAction, AuditStatus, Prisma } from '@prisma/client';
import prisma from '../utils/prisma';
import logger from '../loggers/logger';
import { getRequestContext } from '../utils/request-context.util';
import {
  escapeCsvCell,
  neutralizeFormulaString,
  sanitizeAuditPayload,
  sanitizeHeaderText,
} from '../utils/audit-sanitizer.util';
import {
  auditLogRepository,
  AuditLogFilterParams,
  PrismaTxOrClient,
} from '../repositories/audit-log.repository';

export const AUDIT_MODULES = [
  'AUTH',
  'USER_RBAC',
  'SYSTEM_CONFIG',
  'BILLING_PAYMENT',
  'WORK_ORDER',
  'INVENTORY',
  'CATALOG_SERVICE',
  'APPOINTMENT_INTAKE',
  'AI_AUTOMATION',
  'ANALYTICS_AI',
  'GENERAL',
] as const;

export type AuditModule = (typeof AUDIT_MODULES)[number] | string;

export interface RecordAuditInput {
  userId?: number | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  module: AuditModule;
  action: AuditAction;
  entityType: string;
  entityId?: number | null;
  entityKey?: string | null;
  status?: AuditStatus;
  summary: string;
  beforeData?: unknown;
  afterData?: unknown;
  errorCode?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

const LOGIN_FAILED_WINDOW_MS = 60_000;
const LOGIN_FAILED_MAX_PER_KEY = 5;
const loginFailedThrottleMap = new Map<string, { count: number; resetAt: number }>();

function shouldRecordLoginFailed(key: string): boolean {
  const now = Date.now();
  if (loginFailedThrottleMap.size > 5000) {
    for (const [k, v] of loginFailedThrottleMap.entries()) {
      if (v.resetAt <= now) loginFailedThrottleMap.delete(k);
    }
  }

  const existing = loginFailedThrottleMap.get(key);
  if (!existing || existing.resetAt <= now) {
    loginFailedThrottleMap.set(key, { count: 1, resetAt: now + LOGIN_FAILED_WINDOW_MS });
    return true;
  }

  if (existing.count >= LOGIN_FAILED_MAX_PER_KEY) {
    return false;
  }

  existing.count += 1;
  return true;
}

function buildCreateInput(input: RecordAuditInput): Prisma.AuditLogUncheckedCreateInput {
  const ctx = getRequestContext();

  const resolvedUserId = input.userId !== undefined ? input.userId : ctx?.actorId ?? null;
  const resolvedActorName =
    input.actorName !== undefined ? input.actorName : ctx?.actorName ?? null;
  const resolvedActorEmail =
    input.actorEmail !== undefined ? input.actorEmail : ctx?.actorEmail ?? null;
  const resolvedActorRole =
    input.actorRole !== undefined ? input.actorRole : ctx?.actorRole ?? null;
  const resolvedIp = input.ipAddress !== undefined ? input.ipAddress : ctx?.ipAddress ?? null;
  const resolvedUa = input.userAgent !== undefined ? input.userAgent : ctx?.userAgent ?? null;
  const resolvedReqId = input.requestId !== undefined ? input.requestId : ctx?.requestId ?? null;

  const cleanBefore = sanitizeAuditPayload(input.beforeData);
  const cleanAfter = sanitizeAuditPayload(input.afterData);

  return {
    user_id: resolvedUserId ?? null,
    actor_name: resolvedActorName ? sanitizeHeaderText(resolvedActorName, 150) : null,
    actor_email: resolvedActorEmail
      ? sanitizeHeaderText(resolvedActorEmail.toLowerCase(), 255)
      : null,
    actor_role: resolvedActorRole ? sanitizeHeaderText(resolvedActorRole, 50) : null,
    module: sanitizeHeaderText(input.module || 'GENERAL', 50),
    action: input.action,
    entity_type: sanitizeHeaderText(input.entityType, 50),
    entity_id: input.entityId ?? null,
    entity_key: input.entityKey ? sanitizeHeaderText(input.entityKey, 100) : null,
    status: input.status ?? AuditStatus.SUCCESS,
    summary: sanitizeHeaderText(input.summary, 500),
    before_data: cleanBefore === null ? Prisma.JsonNull : (cleanBefore as Prisma.InputJsonValue),
    after_data: cleanAfter === null ? Prisma.JsonNull : (cleanAfter as Prisma.InputJsonValue),
    error_code: input.errorCode ? sanitizeHeaderText(input.errorCode, 100) : null,
    ip_address: resolvedIp ? sanitizeHeaderText(resolvedIp, 45) : null,
    user_agent: resolvedUa ? sanitizeHeaderText(resolvedUa, 500) : null,
    request_id: resolvedReqId ? sanitizeHeaderText(resolvedReqId, 64) : null,
  };
}

function mapListItem(row: {
  id: number;
  user_id: number | null;
  actor_name: string | null;
  actor_email: string | null;
  actor_role: string | null;
  module: string;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  entity_key: string | null;
  status: string;
  summary: string;
  error_code: string | null;
  ip_address: string | null;
  request_id: string | null;
  created_at: Date;
}) {
  return {
    id: row.id,
    userId: row.user_id,
    actorName: row.actor_name,
    actorEmail: row.actor_email,
    actorRole: row.actor_role,
    module: row.module,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    entityKey: row.entity_key,
    status: row.status,
    summary: row.summary,
    errorCode: row.error_code,
    ipAddress: row.ip_address,
    requestId: row.request_id,
    createdAt: row.created_at,
  };
}

export class AuditLogService {
  /**
   * Synchronous write inside an active Prisma transaction (`tx`).
   * Rolls back atomically if the enclosing business transaction fails.
   */
  async record(tx: PrismaTxOrClient, input: RecordAuditInput): Promise<void> {
    if (typeof tx?.auditLog?.create !== 'function') {
      return;
    }
    const data = buildCreateInput(input);
    await auditLogRepository.create(tx, data);
  }

  /**
   * Independent best-effort write outside transactions (Auth, Failure, Config, Export).
   * Never throws; falls back to Winston logger if DB write fails.
   */
  async recordSafe(input: RecordAuditInput): Promise<void> {
    try {
      if (typeof prisma?.auditLog?.create !== 'function') {
        return;
      }
      const data = buildCreateInput(input);
      await auditLogRepository.create(prisma, data);
    } catch (error) {
      logger.warn('AuditLogService.recordSafe failed, falling back to Winston', {
        module: input.module,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Rate-limited LOGIN_FAILED recorder for both internal-web and customer-web.
   * Never accepts or logs passwords.
   */
  async recordLoginFailed(params: {
    userId?: number | null;
    email?: string | null;
    actorName?: string | null;
    actorRole?: string | null;
    portal?: string;
    reasonCode: string;
    summary?: string;
  }): Promise<void> {
    const ctx = getRequestContext();
    const ip = ctx?.ipAddress || 'unknown';
    const normalizedEmail = (params.email || 'unknown').trim().toLowerCase();
    const throttleKey = `${ip}:${normalizedEmail}`;

    if (!shouldRecordLoginFailed(throttleKey)) {
      return;
    }

    await this.recordSafe({
      userId: params.userId ?? null,
      actorName: params.actorName ?? null,
      actorEmail: params.email ?? null,
      actorRole: params.actorRole ?? (params.portal === 'customer' ? 'CUSTOMER' : null),
      module: 'AUTH',
      action: AuditAction.LOGIN_FAILED,
      entityType: 'AUTH_SESSION',
      entityId: params.userId ?? null,
      entityKey: normalizedEmail !== 'unknown' ? normalizedEmail : undefined,
      status: AuditStatus.FAILURE,
      errorCode: params.reasonCode,
      summary:
        params.summary ||
        `Đăng nhập thất bại (${params.portal === 'customer' ? 'Customer' : 'Internal'}) cho ${normalizedEmail}`,
      afterData: {
        portal: params.portal || 'unknown',
        reasonCode: params.reasonCode,
      },
    });
  }

  async listAuditLogs(query: AuditLogFilterParams) {
    const now = new Date();
    let fromDate = query.fromDate;
    const toDate = query.toDate;

    // Enforce bounded query window when no specific correlation/entity filter is set
    if (!fromDate && !toDate && !query.requestId && query.entityId === undefined) {
      fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    if (fromDate && toDate) {
      const diffDays = (toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays < 0) {
        throw Object.assign(new Error('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.'), {
          statusCode: 400,
          code: 'INVALID_DATE_RANGE',
        });
      }
      if (diffDays > 90) {
        throw Object.assign(new Error('Khoảng thời gian tra cứu tối đa 90 ngày mỗi lần.'), {
          statusCode: 400,
          code: 'DATE_RANGE_TOO_LARGE',
        });
      }
    }

    const { items, total, page, limit } = await auditLogRepository.findManyPaginated({
      ...query,
      fromDate,
      toDate,
    });

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      items: items.map(mapListItem),
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getAuditLogById(id: number) {
    const row = await auditLogRepository.findById(id);
    if (!row) {
      throw Object.assign(new Error('Không tìm thấy bản ghi nhật ký hệ thống.'), {
        statusCode: 404,
        code: 'AUDIT_LOG_NOT_FOUND',
      });
    }

    return {
      ...mapListItem(row),
      userAgent: row.user_agent,
      beforeData: row.before_data,
      afterData: row.after_data,
      user: row.user
        ? {
            id: row.user.id,
            fullName: row.user.full_name,
            email: row.user.email,
            isActive: row.user.is_active,
          }
        : null,
    };
  }

  async getMeta() {
    const stats = await auditLogRepository.getQuickStats();

    return {
      modules: [
        { value: 'AUTH', label: 'Xác thực' },
        { value: 'USER_RBAC', label: 'Quản lý tài khoản' },
        { value: 'SYSTEM_CONFIG', label: 'Cấu hình hệ thống' },
        { value: 'BILLING_PAYMENT', label: 'Hóa đơn thanh toán' },
        { value: 'WORK_ORDER', label: 'Lệnh sửa chữa' },
        { value: 'INVENTORY', label: 'Kho phụ tùng' },
        { value: 'CATALOG_SERVICE', label: 'Danh mục dịch vụ' },
        { value: 'APPOINTMENT_INTAKE', label: 'Lịch hẹn tiếp nhận' },
        { value: 'AI_AUTOMATION', label: 'Tự động hóa AI' },
        { value: 'GENERAL', label: 'Hệ thống khác' },
      ],
      actions: [
        { value: 'CREATE', label: 'Tạo mới' },
        { value: 'UPDATE', label: 'Cập nhật' },
        { value: 'DELETE', label: 'Xóa / Vô hiệu hóa' },
        { value: 'STATUS_CHANGE', label: 'Đổi trạng thái' },
        { value: 'LOGIN', label: 'Đăng nhập' },
        { value: 'LOGOUT', label: 'Đăng xuất' },
        { value: 'LOGIN_FAILED', label: 'Đăng nhập thất bại' },
        { value: 'PASSWORD_CHANGE', label: 'Đổi mật khẩu' },
        { value: 'PASSWORD_RESET', label: 'Đặt lại mật khẩu' },
        { value: 'PERMISSION_CHANGE', label: 'Thay đổi quyền' },
        { value: 'CONFIG_CHANGE', label: 'Thay đổi cấu hình' },
        { value: 'EXPORT', label: 'Xuất dữ liệu' },
        { value: 'ACCESS_DENIED', label: 'Từ chối truy cập (403)' },
      ],
      roles: [
        { value: 'ADMIN', label: 'Quản trị viên' },
        { value: 'MANAGER', label: 'Quản lý' },
        { value: 'SA', label: 'Cố vấn dịch vụ' },
        { value: 'DESK STAFF', label: 'Nhân viên quầy' },
        { value: 'TECHNICIAN', label: 'Kỹ thuật viên' },
        { value: 'CUSTOMER', label: 'Khách hàng' },
        { value: 'SYSTEM', label: 'Hệ thống' },
      ],
      statuses: [
        { value: 'SUCCESS', label: 'Thành công' },
        { value: 'FAILURE', label: 'Thất bại' },
      ],
      stats: {
        todayCount: stats.todayCount,
        failedLast24hCount: stats.failedLast24hCount,
        latestAdminLog: stats.latestAdminLog
          ? {
              id: stats.latestAdminLog.id,
              summary: stats.latestAdminLog.summary,
              action: stats.latestAdminLog.action,
              actorName: stats.latestAdminLog.actor_name,
              actorEmail: stats.latestAdminLog.actor_email,
              createdAt: stats.latestAdminLog.created_at,
            }
          : null,
      },
    };
  }

  private async prepareExportData(query: AuditLogFilterParams, exportFormat: 'CSV' | 'XLSX') {
    const now = new Date();
    const fromDate = query.fromDate ?? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const toDate = query.toDate ?? now;

    const diffDays = (toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays < 0) {
      throw Object.assign(new Error('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.'), {
        statusCode: 400,
        code: 'INVALID_DATE_RANGE',
      });
    }
    if (diffDays > 31) {
      throw Object.assign(new Error('Xuất báo cáo chỉ hỗ trợ tối đa 31 ngày mỗi lần.'), {
        statusCode: 400,
        code: 'EXPORT_DATE_RANGE_TOO_LARGE',
      });
    }

    const MAX_EXPORT_ROWS = 5000;
    const rows = await auditLogRepository.findForExport(
      { ...query, fromDate, toDate },
      MAX_EXPORT_ROWS + 1
    );

    const truncated = rows.length > MAX_EXPORT_ROWS;
    const exportRows = truncated ? rows.slice(0, MAX_EXPORT_ROWS) : rows;

    await this.recordSafe({
      module: 'AI_AUTOMATION',
      action: AuditAction.EXPORT,
      entityType: 'AUDIT_LOG',
      entityKey: exportFormat === 'XLSX' ? 'EXCEL_EXPORT' : 'CSV_EXPORT',
      status: AuditStatus.SUCCESS,
      summary: `Xuất ${exportRows.length} dòng nhật ký hệ thống ra ${exportFormat}${truncated ? ' (đã giới hạn 5.000 dòng)' : ''}`,
      afterData: {
        format: exportFormat,
        rowCount: exportRows.length,
        truncated,
        filters: {
          module: query.module || null,
          action: query.action || null,
          actorRole: query.actorRole || null,
          status: query.status || null,
          fromDate: fromDate.toISOString(),
          toDate: toDate.toISOString(),
        },
      },
    });

    return { exportRows, fromDate, toDate, truncated };
  }

  async exportAuditLogsJson(query: AuditLogFilterParams) {
    const { exportRows, fromDate, toDate, truncated } = await this.prepareExportData(query, 'XLSX');
    return {
      rows: exportRows.map((r) => {
        const mapped = mapListItem(r);
        return {
          ...mapped,
          actorName: neutralizeFormulaString(mapped.actorName),
          actorEmail: neutralizeFormulaString(mapped.actorEmail),
          actorRole: neutralizeFormulaString(mapped.actorRole),
          module: neutralizeFormulaString(mapped.module),
          action: neutralizeFormulaString(mapped.action),
          entityType: neutralizeFormulaString(mapped.entityType),
          entityKey: neutralizeFormulaString(mapped.entityKey),
          errorCode: neutralizeFormulaString(mapped.errorCode),
          summary: neutralizeFormulaString(mapped.summary),
          ipAddress: neutralizeFormulaString(mapped.ipAddress),
          requestId: neutralizeFormulaString(mapped.requestId),
          userAgent: neutralizeFormulaString(r.user_agent),
        };
      }),
      meta: {
        fromDate: fromDate.toISOString(),
        toDate: toDate.toISOString(),
        rowCount: exportRows.length,
        truncated,
      },
    };
  }

  async exportAuditLogsCsv(query: AuditLogFilterParams): Promise<{
    csv: string;
    rowCount: number;
    truncated: boolean;
  }> {
    const { exportRows, truncated } = await this.prepareExportData(query, 'CSV');

    const headers = [
      'ID',
      'Thoi gian (UTC)',
      'Nguoi thuc hien',
      'Email',
      'Vai tro',
      'Phan he',
      'Hanh dong',
      'Doi tuong',
      'ID doi tuong',
      'Ma doi tuong',
      'Ket qua',
      'Ma loi',
      'Mo ta',
      'Dia chi IP',
      'Request ID',
    ];

    const lines: string[] = [headers.map((h) => escapeCsvCell(h)).join(',')];
    for (const r of exportRows) {
      lines.push(
        [
          r.id,
          r.created_at,
          r.actor_name || '',
          r.actor_email || '',
          r.actor_role || '',
          r.module,
          r.action,
          r.entity_type,
          r.entity_id ?? '',
          r.entity_key || '',
          r.status,
          r.error_code || '',
          r.summary,
          r.ip_address || '',
          r.request_id || '',
        ]
          .map((cell) => escapeCsvCell(cell))
          .join(',')
      );
    }

    return {
      csv: `\uFEFF${lines.join('\r\n')}`,
      rowCount: exportRows.length,
      truncated,
    };
  }
}

export const auditLogService = new AuditLogService();

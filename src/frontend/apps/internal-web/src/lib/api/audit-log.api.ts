import api from '../axios';

export type AuditStatus = 'SUCCESS' | 'FAILURE';

const AUDIT_ACTION_LABELS: Record<string, string> = {
  CREATE: 'Tạo mới',
  UPDATE: 'Cập nhật',
  DELETE: 'Xóa / Vô hiệu hóa',
  STATUS_CHANGE: 'Đổi trạng thái',
  LOGIN: 'Đăng nhập',
  LOGOUT: 'Đăng xuất',
  LOGIN_FAILED: 'Đăng nhập thất bại',
  PASSWORD_CHANGE: 'Đổi mật khẩu',
  PASSWORD_RESET: 'Đặt lại mật khẩu',
  PERMISSION_CHANGE: 'Thay đổi quyền',
  CONFIG_CHANGE: 'Thay đổi cấu hình',
  EXPORT: 'Xuất dữ liệu',
  ACCESS_DENIED: 'Từ chối truy cập',
};

export function getAuditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] || action;
}

const AUDIT_MODULE_LABELS: Record<string, string> = {
  AUTH: 'Xác thực',
  USER_RBAC: 'Quản lý tài khoản',
  SYSTEM_CONFIG: 'Cấu hình hệ thống',
  BILLING_PAYMENT: 'Hóa đơn thanh toán',
  WORK_ORDER: 'Lệnh sửa chữa',
  INVENTORY: 'Kho phụ tùng',
  CATALOG_SERVICE: 'Danh mục dịch vụ',
  APPOINTMENT_INTAKE: 'Lịch hẹn tiếp nhận',
  AI_AUTOMATION: 'Tự động hóa AI',
  GENERAL: 'Hệ thống khác',
};

const AUDIT_ENTITY_TYPE_LABELS: Record<string, string> = {
  AUTH_SESSION: 'Phiên đăng nhập',
  USER: 'Tài khoản',
  EMPLOYEE: 'Nhân viên',
  SYSTEM_CONFIG: 'Cấu hình hệ thống',
  INVOICE: 'Hóa đơn',
  PAYMENT: 'Thanh toán',
  WORK_ORDER: 'Phiếu công việc',
  QUOTATION: 'Báo giá',
  QC_RECORD: 'Phiếu kiểm định QC',
  VEHICLE_RELEASE: 'Bàn giao xe',
  GOODS_RECEIPT: 'Phiếu nhập kho',
  INVENTORY_ITEM: 'Phụ tùng kho',
  SERVICE: 'Dịch vụ',
  SERVICE_CATEGORY: 'Nhóm dịch vụ',
  JOB_TYPE: 'Loại công việc',
  SYSTEM_CATALOG: 'Danh mục chung',
  APPOINTMENT: 'Lịch hẹn',
  INTAKE_RECORD: 'Phiếu tiếp nhận',
  AI_JOB_PLAN_APPLY: 'Kế hoạch AI',
  AUDIT_LOG: 'Nhật ký hệ thống',
  API_ENDPOINT: 'Đường dẫn API',
};

const AUDIT_ENTITY_KEY_LABELS: Record<string, string> = {
  WORKSHOP: 'Thông tin xưởng',
  APPEARANCE: 'Giao diện Website',
  NOTIFICATIONS: 'Thông báo',
  MAINTENANCE: 'Chế độ bảo trì',
  BOOKING: 'Thiết lập đặt lịch',
  CSV_EXPORT: 'Xuất CSV',
};

export function getAuditModuleLabel(module: string): string {
  return AUDIT_MODULE_LABELS[module] || module;
}

export function getAuditEntityTypeLabel(entityType: string): string {
  return AUDIT_ENTITY_TYPE_LABELS[entityType] || entityType;
}

export function formatAuditEntityDisplay(
  entityType: string,
  entityKey: string | null,
  entityId: number | null
): string {
  const typeLabel = getAuditEntityTypeLabel(entityType);
  if (entityKey) {
    const mappedKey = AUDIT_ENTITY_KEY_LABELS[entityKey] || entityKey;
    return `${typeLabel}: ${mappedKey}`;
  }
  if (entityId !== null && entityId !== undefined) {
    return `${typeLabel} #${entityId}`;
  }
  return typeLabel;
}

const AUDIT_ROLE_BADGE_STYLES: Record<string, string> = {
  ADMIN: 'bg-rose-50 text-rose-700 border-rose-200',
  MANAGER: 'bg-purple-50 text-purple-700 border-purple-200',
  SA: 'bg-blue-50 text-[#0050cd] border-blue-200',
  ADVISOR: 'bg-blue-50 text-[#0050cd] border-blue-200',
  'DESK STAFF': 'bg-amber-50 text-amber-800 border-amber-200',
  FRONT_DESK: 'bg-amber-50 text-amber-800 border-amber-200',
  TECHNICIAN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CUSTOMER: 'bg-sky-50 text-sky-700 border-sky-200',
  SYSTEM: 'bg-slate-800 text-white border-slate-700',
};

export function getAuditRoleBadgeStyle(role: string | null | undefined): string {
  if (!role) return 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    AUDIT_ROLE_BADGE_STYLES[role.toUpperCase().trim()] ||
    'bg-slate-100 text-slate-700 border-slate-200'
  );
}

const AUDIT_ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  MANAGER: 'Quản lý',
  SA: 'Cố vấn dịch vụ',
  ADVISOR: 'Cố vấn dịch vụ',
  SERVICE_ADVISOR: 'Cố vấn dịch vụ',
  'DESK STAFF': 'Nhân viên quầy',
  FRONT_DESK: 'Nhân viên quầy',
  DESK_STAFF: 'Nhân viên quầy',
  STAFF: 'Nhân viên',
  TECHNICIAN: 'Kỹ thuật viên',
  CUSTOMER: 'Khách hàng',
  SYSTEM: 'Hệ thống',
};

export function getAuditRoleLabel(role: string | null | undefined): string {
  if (!role) return '—';
  return AUDIT_ROLE_LABELS[role.toUpperCase().trim()] || role;
}

export interface AuditLogListItem {
  id: number;
  userId: number | null;
  actorName: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  module: string;
  action: string;
  entityType: string;
  entityId: number | null;
  entityKey: string | null;
  status: AuditStatus;
  summary: string;
  errorCode: string | null;
  ipAddress: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface AuditLogDetail extends AuditLogListItem {
  userAgent: string | null;
  beforeData: Record<string, unknown> | unknown[] | null;
  afterData: Record<string, unknown> | unknown[] | null;
  user: {
    id: number;
    fullName: string;
    email: string;
    isActive: boolean;
  } | null;
}

export interface AuditLogFilterOption {
  value: string;
  label: string;
}

export interface AuditLogMeta {
  modules: AuditLogFilterOption[];
  actions: AuditLogFilterOption[];
  roles: AuditLogFilterOption[];
  statuses: AuditLogFilterOption[];
  stats: {
    todayCount: number;
    failedLast24hCount: number;
    latestAdminLog: {
      id: number;
      summary: string;
      action: string;
      actorName: string | null;
      actorEmail: string | null;
      createdAt: string;
    } | null;
  };
}

export interface AuditLogQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  module?: string;
  action?: string;
  actorRole?: string;
  userId?: number;
  entityType?: string;
  entityId?: number;
  status?: AuditStatus | '';
  requestId?: string;
  fromDate?: string;
  toDate?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AuditLogListResponse {
  success: boolean;
  code: number;
  message: string;
  data: AuditLogListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  timestamp: string;
}

function cleanParams(params: AuditLogQueryParams): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export interface AuditLogExportRow extends AuditLogListItem {
  userAgent?: string | null;
}

export interface AuditLogExportJsonResponse {
  data: {
    rows: AuditLogExportRow[];
    meta: {
      fromDate: string;
      toDate: string;
      rowCount: number;
      truncated: boolean;
    };
  };
}

function sanitizeExcelText(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value).replace(/[\r\n]+/g, ' ').trim();
  if (/^[=+\-@\t]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export const auditLogApi = {
  getList: async (
    params: AuditLogQueryParams,
    signal?: AbortSignal
  ): Promise<AuditLogListResponse> => {
    const res = await api.get<AuditLogListResponse>('/api/audit-logs', {
      params: cleanParams(params),
      signal,
    });
    return res.data;
  },

  getById: async (id: number, signal?: AbortSignal): Promise<AuditLogDetail> => {
    const res = await api.get<{ data: AuditLogDetail }>(`/api/audit-logs/${id}`, {
      signal,
    });
    return res.data.data;
  },

  getMeta: async (signal?: AbortSignal): Promise<AuditLogMeta> => {
    const res = await api.get<{ data: AuditLogMeta }>('/api/audit-logs/meta', {
      signal,
    });
    return res.data.data;
  },

  exportExcel: async (params: AuditLogQueryParams): Promise<{ rowCount: number; truncated: boolean }> => {
    const { page: _p, limit: _l, ...rest } = params;
    const res = await api.get<AuditLogExportJsonResponse>('/api/audit-logs/export', {
      params: { ...cleanParams(rest), format: 'json' },
    });

    const { rows, meta } = res.data.data;
    const excelRows = rows.map((row, index) => ({
      STT: index + 1,
      'Mã log': `#${row.id}`,
      'Thời gian': new Date(row.createdAt).toLocaleString('vi-VN'),
      'Người thực hiện': sanitizeExcelText(row.actorName || row.actorEmail || 'Hệ thống'),
      Email: sanitizeExcelText(row.actorEmail || '—'),
      'Vai trò': sanitizeExcelText(getAuditRoleLabel(row.actorRole)),
      'Phân hệ': sanitizeExcelText(getAuditModuleLabel(row.module)),
      'Hành động': sanitizeExcelText(getAuditActionLabel(row.action)),
      'Đối tượng': sanitizeExcelText(
        formatAuditEntityDisplay(row.entityType, row.entityKey, row.entityId)
      ),
      'Mô tả sự kiện': sanitizeExcelText(row.summary || '—'),
      'Kết quả': row.status === 'SUCCESS' ? 'Thành công' : 'Thất bại',
      'Mã lỗi': sanitizeExcelText(row.errorCode || '—'),
      'Địa chỉ IP': sanitizeExcelText(row.ipAddress || '—'),
      'Request ID': sanitizeExcelText(row.requestId || '—'),
    }));

    const fromStr = new Date(meta.fromDate).toLocaleString('vi-VN');
    const toStr = new Date(meta.toDate).toLocaleString('vi-VN');
    const exportedAt = new Date().toLocaleString('vi-VN');

    const reportHeader = [
      ['TRUNG TÂM BẢO DƯỠNG & SỬA CHỮA Ô TÔ AUTOCARE PRO'],
      ['BÁO CÁO NHẬT KÝ HỆ THỐNG (SYSTEM AUDIT LOG)'],
      [],
      ['Khoảng thời gian:', `${fromStr} - ${toStr}`],
      [
        'Ngày xuất báo cáo:',
        exportedAt,
        '',
        'Tổng số bản ghi:',
        meta.truncated ? `${meta.rowCount} (giới hạn tối đa 5.000)` : meta.rowCount,
      ],
      [],
    ];

    const XLSX = await import('xlsx');
    const worksheet = XLSX.utils.aoa_to_sheet(reportHeader);
    XLSX.utils.sheet_add_json(worksheet, excelRows, { origin: 'A7' });

    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 13 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 13 } },
    ];

    worksheet['!cols'] = [
      { wch: 6 },  // STT
      { wch: 10 }, // Mã log
      { wch: 20 }, // Thời gian
      { wch: 22 }, // Người thực hiện
      { wch: 26 }, // Email
      { wch: 18 }, // Vai trò
      { wch: 22 }, // Phân hệ
      { wch: 20 }, // Hành động
      { wch: 28 }, // Đối tượng
      { wch: 44 }, // Mô tả sự kiện
      { wch: 14 }, // Kết quả
      { wch: 22 }, // Mã lỗi
      { wch: 16 }, // Địa chỉ IP
      { wch: 38 }, // Request ID
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Nhật ký hệ thống');
    const now = new Date();
    const fileStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    XLSX.writeFile(workbook, `NhatKyHeThong_${fileStamp}.xlsx`);

    return { rowCount: meta.rowCount, truncated: meta.truncated };
  },
};

import prisma from '../utils/prisma';
import { getCache, setCache, deleteCache } from '../utils/redis.util';
import { getIO } from '../socket';
import { auditLogService } from './audit-log.service';
import { computeAuditDiff } from '../utils/audit-sanitizer.util';
import { AuditAction, AuditStatus } from '@prisma/client';

export interface WorkshopHoliday {
  date: string;
  label: string;
}

export interface WorkshopConfig {
  logoUrl: string | null;
  workshopName: string;
  legalEntityName: string;
  taxCode: string;
  streetAddress: string;
  ward: string;
  district: string;
  province: string;
  googleMapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  hotline: string;
  contactEmail: string;
  websiteUrl: string;
  representativeName: string;
  allowedWeekdays: number[];
  openTime: string;
  closeTime: string;
  hasBreakTime: boolean;
  breakStart: string;
  breakEnd: string;
  holidays: WorkshopHoliday[];
}

export type PrimaryFontOption = 'Be Vietnam Pro' | 'Inter' | 'Plus Jakarta Sans' | 'Roboto';
export type SecondaryFontOption = 'JetBrains Mono' | 'IBM Plex Mono' | 'Space Mono' | 'None';

export interface AppearanceConfig {
  logoUrl: string | null;
  faviconUrl: string | null;
  siteName: string;
  brandDisplayName: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    border: string;
  };
  typography: {
    primaryFont: PrimaryFontOption;
    secondaryFont: SecondaryFontOption;
    baseFontSizePx: 14 | 15 | 16;
  };
  content: {
    metaTitle: string;
    metaDescription: string;
    homepageAnnouncement: string;
    showAnnouncement: boolean;
  };
}

export type NotificationSendTiming =
  | 'IMMEDIATE'
  | 'DELAY_5M'
  | 'BEFORE_24H'
  | 'BUSINESS_HOURS_ONLY';

export type NotificationEventKey =
  | 'BOOKING_CREATED'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_CANCELLED'
  | 'QUOTE_PENDING_APPROVAL'
  | 'REPAIR_COMPLETED'
  | 'QC_FAILED'
  | 'PAYMENT_SUCCESS'
  | 'VEHICLE_READY_HANDOVER'
  | 'AUTH_OTP_REGISTER'
  | 'AUTH_OTP_RESET_PASSWORD'
  | 'AUTH_SECURITY_ALERT';

export interface NotificationEventConfig {
  eventKey: NotificationEventKey;
  label: string;
  audience: 'CUSTOMER' | 'INTERNAL';
  mappedTypes: string[];
  enabled: boolean;
  inApp: boolean;
  email: boolean;
  sendTiming: NotificationSendTiming;
  customOverride: boolean;
  inAppTemplate: {
    title: string;
    body: string;
  };
  emailTemplate: {
    subject: string;
    body: string;
  };
}

export interface NotificationConfig {
  channels: {
    inAppEnabled: boolean;
    emailEnabled: boolean;
  };
  events: NotificationEventConfig[];
}

export interface MaintenanceConfig {
  enabled: boolean;
  scheduleEnabled: boolean;
  scheduledStartAt: string | null;
  estimatedEndAt: string | null;
  notifyBeforeMinutes: number;
  autoResumeAtEnd: boolean;
  title: string;
  message: string;
  bannerUrl: string | null;
  useWorkshopLogo: boolean;
  supportHotline: string;
  supportEmail: string;
}

export type MaintenanceRuntimeStatus =
  | 'ONLINE'
  | 'SCHEDULED'
  | 'PRE_MAINTENANCE_WARNING'
  | 'MAINTENANCE';

export interface MaintenanceRuntimeState {
  status: MaintenanceRuntimeStatus;
  isEffectiveMaintenance: boolean;
  isInWarningWindow: boolean;
  remainingSecondsToStart: number | null;
  remainingSecondsToEnd: number | null;
  serverNow: string;
  config: MaintenanceConfig;
}

export const CONFIG_CATALOG_KEYS = {
  WORKSHOP: '__WORKSHOP_CONFIG__',
  APPEARANCE: '__APPEARANCE_CONFIG__',
  NOTIFICATION: '__NOTIFICATION_CONFIG__',
  MAINTENANCE: '__MAINTENANCE_CONFIG__',
} as const;

const CACHE_TTL_SECONDS = 60;
const CACHE_KEY_PREFIX = 'sys_cfg:';

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_YYYYMMDD_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const TAX_CODE_REGEX = /^\d{10}(-\d{3})?$/;

export const ALLOWED_TEMPLATE_VARIABLES = [
  'customerName',
  'workOrderCode',
  'appointmentDate',
  'appointmentTime',
  'licensePlate',
  'totalAmount',
  'advisorName',
  'workshopHotline',
  'otpCode',
] as const;

export const DEFAULT_WORKSHOP_CONFIG: WorkshopConfig = {
  logoUrl: null,
  workshopName: 'AutoCare Pro Thủ Đức',
  legalEntityName: 'Công ty TNHH Dịch vụ Kỹ thuật Ô tô AutoCare Pro',
  taxCode: '0316892451',
  streetAddress: 'Khu Công Nghệ Cao',
  ward: 'Phường Tăng Nhơn Phú A',
  district: 'TP. Thủ Đức',
  province: 'TP. Hồ Chí Minh',
  googleMapsUrl: 'https://maps.google.com/?q=10.841128,106.809883',
  latitude: 10.841128,
  longitude: 106.809883,
  hotline: '1900 6868',
  contactEmail: 'cskh@autocarepro.vn',
  websiteUrl: 'https://autocarepro.vn',
  representativeName: 'Nguyễn Minh Tuấn',
  allowedWeekdays: [1, 2, 3, 4, 5, 6],
  openTime: '07:30',
  closeTime: '17:30',
  hasBreakTime: true,
  breakStart: '12:00',
  breakEnd: '13:30',
  holidays: [],
};

export const DEFAULT_APPEARANCE_CONFIG: AppearanceConfig = {
  logoUrl: null,
  faviconUrl: null,
  siteName: 'AutoCare Pro',
  brandDisplayName: 'AutoCare Pro',
  colors: {
    primary: '#0050CD',
    secondary: '#059669',
    accent: '#0866FF',
    background: '#F6F8FC',
    text: '#0F172A',
    border: '#E2E8F0',
  },
  typography: {
    primaryFont: 'Be Vietnam Pro',
    secondaryFont: 'JetBrains Mono',
    baseFontSizePx: 15,
  },
  content: {
    metaTitle: 'AutoCare Pro – Cổng Dịch vụ Kỹ thuật Ô tô',
    metaDescription:
      'Đặt lịch bảo dưỡng, theo dõi tiến độ sửa chữa trực tiếp, duyệt báo giá minh bạch và thanh toán SePay tại AutoCare Pro.',
    homepageAnnouncement: '',
    showAnnouncement: false,
  },
};

export const DEFAULT_NOTIFICATION_EVENTS: NotificationEventConfig[] = [
  {
    eventKey: 'BOOKING_CREATED',
    label: 'Khách hàng đặt lịch thành công',
    audience: 'CUSTOMER',
    mappedTypes: ['GENERAL'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Đặt lịch bảo dưỡng thành công',
      body: 'Xin chào {{customerName}}, lịch hẹn cho xe {{licensePlate}} vào {{appointmentTime}} ngày {{appointmentDate}} đã được ghi nhận.',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Xác nhận tiếp nhận yêu cầu đặt lịch xe {{licensePlate}}',
      body: 'Kính chào {{customerName}},\n\nXưởng đã tiếp nhận yêu cầu đặt lịch hẹn vào lúc {{appointmentTime}} ngày {{appointmentDate}} cho xe {{licensePlate}}.\nHotline hỗ trợ: {{workshopHotline}}.',
    },
  },
  {
    eventKey: 'BOOKING_CONFIRMED',
    label: 'Lịch hẹn được xác nhận',
    audience: 'CUSTOMER',
    mappedTypes: ['APPOINTMENT_CONFIRMED', 'APPOINTMENT_RESCHEDULED'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Lịch hẹn đã được xác nhận',
      body: 'Lịch hẹn ngày {{appointmentDate}} lúc {{appointmentTime}} cho xe {{licensePlate}} đã được xác nhận.',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Lịch hẹn ngày {{appointmentDate}} đã được xác nhận',
      body: 'Kính chào {{customerName}},\n\nLịch hẹn của Quý khách lúc {{appointmentTime}} ngày {{appointmentDate}} (xe {{licensePlate}}) đã được xác nhận thành công.',
    },
  },
  {
    eventKey: 'BOOKING_CANCELLED',
    label: 'Lịch hẹn bị hủy',
    audience: 'CUSTOMER',
    mappedTypes: ['APPOINTMENT_CANCELLED'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Thông báo hủy lịch hẹn',
      body: 'Lịch hẹn ngày {{appointmentDate}} lúc {{appointmentTime}} của xe {{licensePlate}} đã được hủy.',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Thông báo hủy lịch hẹn xe {{licensePlate}}',
      body: 'Kính chào {{customerName}},\n\nLịch hẹn vào {{appointmentTime}} ngày {{appointmentDate}} cho xe {{licensePlate}} đã được hủy. Vui lòng liên hệ {{workshopHotline}} nếu cần đặt lại.',
    },
  },
  {
    eventKey: 'QUOTE_PENDING_APPROVAL',
    label: 'Báo giá chờ khách hàng phê duyệt',
    audience: 'CUSTOMER',
    mappedTypes: ['QUOTATION_SENT'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Báo giá mới chờ phê duyệt',
      body: 'Lệnh sửa chữa {{workOrderCode}} (xe {{licensePlate}}) đã có báo giá chi tiết {{totalAmount}}. Vui lòng kiểm tra và phê duyệt.',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Báo giá lệnh {{workOrderCode}} đang chờ phê duyệt',
      body: 'Kính chào {{customerName}},\n\nCố vấn {{advisorName}} đã gửi báo giá cho lệnh {{workOrderCode}} (xe {{licensePlate}}) với tổng dự kiến {{totalAmount}}.',
    },
  },
  {
    eventKey: 'REPAIR_COMPLETED',
    label: 'Công việc sửa chữa hoàn thành',
    audience: 'CUSTOMER',
    mappedTypes: ['QC_PASSED'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'DELAY_5M',
    customOverride: false,
    inAppTemplate: {
      title: 'Hoàn tất sửa chữa & kiểm định',
      body: 'Xe {{licensePlate}} thuộc lệnh {{workOrderCode}} đã hoàn thành sửa chữa và vượt qua kiểm định chất lượng.',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Xe {{licensePlate}} đã hoàn thành sửa chữa',
      body: 'Kính chào {{customerName}},\n\nCông việc sửa chữa cho lệnh {{workOrderCode}} (xe {{licensePlate}}) đã hoàn tất và đạt kiểm định chất lượng.',
    },
  },
  {
    eventKey: 'QC_FAILED',
    label: 'QC không đạt',
    audience: 'INTERNAL',
    mappedTypes: ['QC_FAILED'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Cảnh báo QC không đạt',
      body: 'Lệnh {{workOrderCode}} (xe {{licensePlate}}) chưa đạt tiêu chuẩn kiểm định QC. Vui lòng phân công xử lý lại.',
    },
    emailTemplate: {
      subject: '[Nội bộ] QC không đạt - Lệnh {{workOrderCode}}',
      body: 'Lệnh sửa chữa {{workOrderCode}} (xe {{licensePlate}}) vừa bị đánh dấu QC không đạt. Cố vấn phụ trách: {{advisorName}}.',
    },
  },
  {
    eventKey: 'PAYMENT_SUCCESS',
    label: 'Thanh toán thành công',
    audience: 'CUSTOMER',
    mappedTypes: ['PAYMENT_SUCCESS'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Thanh toán hóa đơn thành công',
      body: 'Đã xác nhận thanh toán {{totalAmount}} cho lệnh {{workOrderCode}} (xe {{licensePlate}}).',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Biên nhận thanh toán lệnh {{workOrderCode}}',
      body: 'Kính chào {{customerName}},\n\nHệ thống đã ghi nhận thanh toán {{totalAmount}} cho lệnh {{workOrderCode}} (xe {{licensePlate}}). Cảm ơn Quý khách đã sử dụng dịch vụ!',
    },
  },
  {
    eventKey: 'VEHICLE_READY_HANDOVER',
    label: 'Xe sẵn sàng bàn giao',
    audience: 'CUSTOMER',
    mappedTypes: ['VEHICLE_READY', 'VEHICLE_HANDOVER'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'BUSINESS_HOURS_ONLY',
    customOverride: false,
    inAppTemplate: {
      title: 'Xe đã sẵn sàng bàn giao',
      body: 'Xe {{licensePlate}} (lệnh {{workOrderCode}}) đã sẵn sàng bàn giao tại xưởng. Liên hệ {{workshopHotline}} khi Quý khách đến nhận xe.',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Xe {{licensePlate}} đã sẵn sàng bàn giao',
      body: 'Kính chào {{customerName}},\n\nXe {{licensePlate}} thuộc lệnh {{workOrderCode}} đã hoàn tất mọi thủ tục và sẵn sàng bàn giao. Cố vấn hỗ trợ: {{advisorName}} ({{workshopHotline}}).',
    },
  },
  {
    eventKey: 'AUTH_OTP_REGISTER',
    label: 'Gửi mã OTP xác thực đăng ký tài khoản (Auth)',
    audience: 'CUSTOMER',
    mappedTypes: ['GENERAL'],
    enabled: true,
    inApp: false,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Xác thực tài khoản mới',
      body: 'Mã OTP đăng ký tài khoản của {{customerName}} là {{otpCode}} (hiệu lực 5 phút).',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Xác thực tài khoản của bạn',
      body: 'Chào mừng {{customerName}} đến với AutoCare Pro!\n\nMã xác thực (OTP) đăng ký tài khoản của bạn là: {{otpCode}} (có hiệu lực trong 5 phút).\nTuyệt đối không chia sẻ mã này cho bất kỳ ai.',
    },
  },
  {
    eventKey: 'AUTH_OTP_RESET_PASSWORD',
    label: 'Gửi mã OTP đặt lại mật khẩu (Auth)',
    audience: 'CUSTOMER',
    mappedTypes: ['GENERAL'],
    enabled: true,
    inApp: false,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Yêu cầu đặt lại mật khẩu',
      body: 'Mã OTP đặt lại mật khẩu của bạn là {{otpCode}} (hiệu lực 5 phút).',
    },
    emailTemplate: {
      subject: '[AutoCare Pro] Mã đặt lại mật khẩu',
      body: 'Chúng tôi vừa nhận được yêu cầu đặt lại mật khẩu.\n\nMã OTP xác thực của bạn là: {{otpCode}} (có hiệu lực trong 5 phút).\nNếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.',
    },
  },
  {
    eventKey: 'AUTH_SECURITY_ALERT',
    label: 'Cảnh báo bảo mật / Khóa đăng nhập (Auth)',
    audience: 'INTERNAL',
    mappedTypes: ['SYSTEM_ALERT'],
    enabled: true,
    inApp: true,
    email: true,
    sendTiming: 'IMMEDIATE',
    customOverride: false,
    inAppTemplate: {
      title: 'Cảnh báo bảo mật tài khoản',
      body: 'Phát hiện nhiều lần đăng nhập sai hoặc thay đổi trạng thái bảo mật tài khoản {{customerName}}.',
    },
    emailTemplate: {
      subject: '[Bảo mật] Cảnh báo hoạt động đăng nhập bất thường',
      body: 'Hệ thống ghi nhận cảnh báo bảo mật liên quan đến tài khoản {{customerName}}. Vui lòng kiểm tra nhật ký đăng nhập hoặc liên hệ quản trị viên ({{workshopHotline}}).',
    },
  },
];

export const DEFAULT_NOTIFICATION_CONFIG: NotificationConfig = {
  channels: {
    inAppEnabled: true,
    emailEnabled: true,
  },
  events: DEFAULT_NOTIFICATION_EVENTS,
};

export const DEFAULT_MAINTENANCE_CONFIG: MaintenanceConfig = {
  enabled: false,
  scheduleEnabled: false,
  scheduledStartAt: null,
  estimatedEndAt: null,
  notifyBeforeMinutes: 30,
  autoResumeAtEnd: true,
  title: 'Hệ thống đang bảo trì & nâng cấp định kỳ',
  message:
    'Chúng tôi đang nâng cấp hệ thống để phục vụ Quý khách tốt hơn. Mọi dữ liệu lịch hẹn và lệnh sửa chữa tại xưởng vẫn được bảo toàn nguyên vẹn.',
  bannerUrl: null,
  useWorkshopLogo: true,
  supportHotline: '1900 6868',
  supportEmail: 'cskh@autocarepro.vn',
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function escapeHtmlValue(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function findUnknownTemplateVariables(template: string): string[] {
  const allowed = new Set<string>(ALLOWED_TEMPLATE_VARIABLES);
  const matches = template.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g);
  const unknown = new Set<string>();
  for (const m of matches) {
    if (m[1] && !allowed.has(m[1])) {
      unknown.add(m[1]);
    }
  }
  return Array.from(unknown);
}

export function renderNotificationTemplate(
  template: string,
  variables: Record<string, string | number | undefined>,
  escapeHtml = false
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (raw, key: string) => {
    const val = variables[key];
    if (val === undefined || val === null) return raw;
    const str = String(val);
    return escapeHtml ? escapeHtmlValue(str) : str;
  });
}

export function resolveMaintenanceRuntime(
  config: MaintenanceConfig,
  now = new Date()
): MaintenanceRuntimeState {
  const nowMs = now.getTime();
  const serverNow = now.toISOString();
  const startMs = config.scheduledStartAt ? Date.parse(config.scheduledStartAt) : Number.NaN;
  const endMs = config.estimatedEndAt ? Date.parse(config.estimatedEndAt) : Number.NaN;
  const hasValidStart = Number.isFinite(startMs);
  const hasValidEnd = Number.isFinite(endMs);

  // 1. Immediate manual activation takes precedence unless autoResumeAtEnd expired
  if (config.enabled) {
    if (config.autoResumeAtEnd && hasValidEnd && nowMs >= endMs) {
      return {
        status: 'ONLINE',
        isEffectiveMaintenance: false,
        isInWarningWindow: false,
        remainingSecondsToStart: null,
        remainingSecondsToEnd: 0,
        serverNow,
        config,
      };
    }

    return {
      status: 'MAINTENANCE',
      isEffectiveMaintenance: true,
      isInWarningWindow: false,
      remainingSecondsToStart: 0,
      remainingSecondsToEnd: hasValidEnd ? Math.max(0, Math.ceil((endMs - nowMs) / 1000)) : null,
      serverNow,
      config,
    };
  }

  // 2. Scheduled maintenance window
  if (config.scheduleEnabled && hasValidStart) {
    if (config.autoResumeAtEnd && hasValidEnd && nowMs >= endMs) {
      return {
        status: 'ONLINE',
        isEffectiveMaintenance: false,
        isInWarningWindow: false,
        remainingSecondsToStart: null,
        remainingSecondsToEnd: 0,
        serverNow,
        config,
      };
    }

    if (nowMs >= startMs) {
      return {
        status: 'MAINTENANCE',
        isEffectiveMaintenance: true,
        isInWarningWindow: false,
        remainingSecondsToStart: 0,
        remainingSecondsToEnd: hasValidEnd ? Math.max(0, Math.ceil((endMs - nowMs) / 1000)) : null,
        serverNow,
        config,
      };
    }

    const notifyWindowMs = Math.max(1, config.notifyBeforeMinutes || 30) * 60_000;
    const warningStartMs = startMs - notifyWindowMs;
    const remainingSecondsToStart = Math.max(0, Math.ceil((startMs - nowMs) / 1000));
    const remainingSecondsToEnd = hasValidEnd
      ? Math.max(0, Math.ceil((endMs - nowMs) / 1000))
      : null;

    if (nowMs >= warningStartMs) {
      return {
        status: 'PRE_MAINTENANCE_WARNING',
        isEffectiveMaintenance: false,
        isInWarningWindow: true,
        remainingSecondsToStart,
        remainingSecondsToEnd,
        serverNow,
        config,
      };
    }

    return {
      status: 'SCHEDULED',
      isEffectiveMaintenance: false,
      isInWarningWindow: false,
      remainingSecondsToStart,
      remainingSecondsToEnd,
      serverNow,
      config,
    };
  }

  return {
    status: 'ONLINE',
    isEffectiveMaintenance: false,
    isInWarningWindow: false,
    remainingSecondsToStart: null,
    remainingSecondsToEnd: null,
    serverNow,
    config,
  };
}

export class SystemConfigService {
  private useCache(): boolean {
    return process.env.NODE_ENV !== 'test';
  }

  private async readCatalogJson<T>(key: string, fallback: T): Promise<T> {
    if (this.useCache()) {
      const cached = await getCache(`${CACHE_KEY_PREFIX}${key}`);
      if (cached) {
        try {
          return JSON.parse(cached) as T;
        } catch {
          // ignore malformed cache
        }
      }
    }

    try {
      const catalogModel = (prisma as any)?.systemCatalog;
      if (!catalogModel || typeof catalogModel.findFirst !== 'function') {
        return structuredClone(fallback);
      }

      const row = await catalogModel.findFirst({
        where: {
          catalog_type: 'TERMS',
          name: key,
        },
      });

      if (!row || !row.description) {
        return structuredClone(fallback);
      }

      const parsed = JSON.parse(row.description) as T;
      if (this.useCache()) {
        await setCache(`${CACHE_KEY_PREFIX}${key}`, JSON.stringify(parsed), CACHE_TTL_SECONDS);
      }
      return parsed;
    } catch {
      return structuredClone(fallback);
    }
  }

  private async writeCatalogJson<T>(key: string, payload: T): Promise<void> {
    const serialized = JSON.stringify(payload);
    const existing = await prisma.systemCatalog.findFirst({
      where: {
        catalog_type: 'TERMS',
        name: key,
      },
    });

    if (existing) {
      await prisma.systemCatalog.update({
        where: { id: existing.id },
        data: {
          description: serialized,
          is_active: true,
          sort_order: 9999,
        },
      });
    } else {
      await prisma.systemCatalog.create({
        data: {
          catalog_type: 'TERMS',
          name: key,
          description: serialized,
          is_active: true,
          sort_order: 9999,
        },
      });
    }

    if (this.useCache()) {
      await deleteCache(`${CACHE_KEY_PREFIX}${key}`);
      await setCache(`${CACHE_KEY_PREFIX}${key}`, serialized, CACHE_TTL_SECONDS);
    }
  }

  private broadcastPortalEvent(event: string, payload: unknown): void {
    try {
      const io = typeof getIO === 'function' ? getIO() : null;
      if (!io) return;
      io.to('portal:internal').emit(event, payload);
      io.to('portal:customer').emit(event, payload);
    } catch {
      // Safe no-op when socket server is not initialized
    }
  }

  // =========================================================
  // 2.1 WORKSHOP CONFIG
  // =========================================================
  sanitizeWorkshopConfig(raw: Partial<WorkshopConfig>, strict = false): WorkshopConfig {
    const merged: WorkshopConfig = {
      ...DEFAULT_WORKSHOP_CONFIG,
      ...raw,
      logoUrl: raw.logoUrl === undefined ? DEFAULT_WORKSHOP_CONFIG.logoUrl : raw.logoUrl || null,
      workshopName: String(raw.workshopName ?? DEFAULT_WORKSHOP_CONFIG.workshopName).trim(),
      legalEntityName: String(raw.legalEntityName ?? DEFAULT_WORKSHOP_CONFIG.legalEntityName).trim(),
      taxCode: String(raw.taxCode ?? DEFAULT_WORKSHOP_CONFIG.taxCode).trim(),
      streetAddress: String(raw.streetAddress ?? DEFAULT_WORKSHOP_CONFIG.streetAddress).trim(),
      ward: String(raw.ward ?? DEFAULT_WORKSHOP_CONFIG.ward).trim(),
      district: String(raw.district ?? DEFAULT_WORKSHOP_CONFIG.district).trim(),
      province: String(raw.province ?? DEFAULT_WORKSHOP_CONFIG.province).trim(),
      googleMapsUrl: String(raw.googleMapsUrl ?? DEFAULT_WORKSHOP_CONFIG.googleMapsUrl).trim(),
      latitude:
        raw.latitude !== undefined && raw.latitude !== null && Number.isFinite(Number(raw.latitude))
          ? Number(raw.latitude)
          : DEFAULT_WORKSHOP_CONFIG.latitude ?? null,
      longitude:
        raw.longitude !== undefined && raw.longitude !== null && Number.isFinite(Number(raw.longitude))
          ? Number(raw.longitude)
          : DEFAULT_WORKSHOP_CONFIG.longitude ?? null,
      hotline: String(raw.hotline ?? DEFAULT_WORKSHOP_CONFIG.hotline).trim(),
      contactEmail: String(raw.contactEmail ?? DEFAULT_WORKSHOP_CONFIG.contactEmail).trim(),
      websiteUrl: String(raw.websiteUrl ?? DEFAULT_WORKSHOP_CONFIG.websiteUrl).trim(),
      representativeName: String(
        raw.representativeName ?? DEFAULT_WORKSHOP_CONFIG.representativeName
      ).trim(),
      openTime: String(raw.openTime ?? DEFAULT_WORKSHOP_CONFIG.openTime).trim(),
      closeTime: String(raw.closeTime ?? DEFAULT_WORKSHOP_CONFIG.closeTime).trim(),
      hasBreakTime: Boolean(raw.hasBreakTime ?? DEFAULT_WORKSHOP_CONFIG.hasBreakTime),
      breakStart: String(raw.breakStart ?? DEFAULT_WORKSHOP_CONFIG.breakStart).trim(),
      breakEnd: String(raw.breakEnd ?? DEFAULT_WORKSHOP_CONFIG.breakEnd).trim(),
      allowedWeekdays: Array.isArray(raw.allowedWeekdays)
        ? Array.from(
            new Set(
              raw.allowedWeekdays
                .map((d) => Number(d))
                .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
            )
          ).sort((a, b) => a - b)
        : [...DEFAULT_WORKSHOP_CONFIG.allowedWeekdays],
      holidays: Array.isArray(raw.holidays)
        ? raw.holidays
            .filter((h) => h && DATE_YYYYMMDD_REGEX.test(String(h.date || '').trim()))
            .map((h) => ({
              date: String(h.date).trim(),
              label: String(h.label || 'Ngày nghỉ lễ').trim(),
            }))
            .sort((a, b) => a.date.localeCompare(b.date))
        : [],
    };

    if (strict) {
      if (!merged.workshopName) throw new Error('Vui lòng nhập tên xưởng dịch vụ.');
      if (!merged.legalEntityName) throw new Error('Vui lòng nhập tên doanh nghiệp / pháp lý.');
      if (merged.taxCode && !TAX_CODE_REGEX.test(merged.taxCode)) {
        throw new Error('Mã số thuế phải gồm 10 chữ số hoặc 10 chữ số kèm mã chi nhánh (VD: 0316892451-001).');
      }
      if (!merged.hotline) throw new Error('Vui lòng nhập số Hotline liên hệ.');
      if (!merged.contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(merged.contactEmail)) {
        throw new Error('Email liên hệ không đúng định dạng.');
      }
      if (merged.allowedWeekdays.length === 0) {
        throw new Error('Phải chọn ít nhất 1 ngày làm việc trong tuần.');
      }
      if (!TIME_HHMM_REGEX.test(merged.openTime) || !TIME_HHMM_REGEX.test(merged.closeTime)) {
        throw new Error('Giờ mở cửa và đóng cửa phải đúng định dạng HH:mm.');
      }
      if (toMinutes(merged.openTime) >= toMinutes(merged.closeTime)) {
        throw new Error('Giờ mở cửa phải nhỏ hơn giờ đóng cửa.');
      }
      if (merged.hasBreakTime) {
        if (!TIME_HHMM_REGEX.test(merged.breakStart) || !TIME_HHMM_REGEX.test(merged.breakEnd)) {
          throw new Error('Thời gian nghỉ giữa ca phải đúng định dạng HH:mm.');
        }
        if (
          toMinutes(merged.breakStart) <= toMinutes(merged.openTime) ||
          toMinutes(merged.breakEnd) >= toMinutes(merged.closeTime) ||
          toMinutes(merged.breakStart) >= toMinutes(merged.breakEnd)
        ) {
          throw new Error('Thời gian nghỉ giữa ca phải nằm trong khung giờ mở cửa và bắt đầu trước giờ kết thúc.');
        }
      }
    }

    return merged;
  }

  async getWorkshopConfig(): Promise<WorkshopConfig> {
    const raw = await this.readCatalogJson<Partial<WorkshopConfig>>(
      CONFIG_CATALOG_KEYS.WORKSHOP,
      DEFAULT_WORKSHOP_CONFIG
    );
    return this.sanitizeWorkshopConfig(raw, false);
  }

  async updateWorkshopConfig(payload: Partial<WorkshopConfig>): Promise<WorkshopConfig> {
    const before = await this.getWorkshopConfig();
    const validated = this.sanitizeWorkshopConfig(payload, true);
    await this.writeCatalogJson(CONFIG_CATALOG_KEYS.WORKSHOP, validated);
    this.broadcastPortalEvent('system:config_updated', { section: 'workshop', data: validated });
    const diff = computeAuditDiff(
      before as unknown as Record<string, unknown>,
      validated as unknown as Record<string, unknown>
    );
    await auditLogService.recordSafe({
      module: 'SYSTEM_CONFIG',
      action: AuditAction.CONFIG_CHANGE,
      entityType: 'SYSTEM_CONFIG',
      entityKey: 'WORKSHOP',
      status: AuditStatus.SUCCESS,
      summary: 'Cập nhật cấu hình thông tin xưởng dịch vụ',
      beforeData: diff.before,
      afterData: diff.after,
    });
    return validated;
  }

  // =========================================================
  // 2.2 APPEARANCE CONFIG
  // =========================================================
  sanitizeAppearanceConfig(raw: Partial<AppearanceConfig>, strict = false): AppearanceConfig {
    const colors = {
      ...DEFAULT_APPEARANCE_CONFIG.colors,
      ...(raw.colors || {}),
    };
    const typography = {
      ...DEFAULT_APPEARANCE_CONFIG.typography,
      ...(raw.typography || {}),
    };
    const content = {
      ...DEFAULT_APPEARANCE_CONFIG.content,
      ...(raw.content || {}),
    };

    const merged: AppearanceConfig = {
      logoUrl: raw.logoUrl === undefined ? DEFAULT_APPEARANCE_CONFIG.logoUrl : raw.logoUrl || null,
      faviconUrl:
        raw.faviconUrl === undefined ? DEFAULT_APPEARANCE_CONFIG.faviconUrl : raw.faviconUrl || null,
      siteName: String(raw.siteName ?? DEFAULT_APPEARANCE_CONFIG.siteName).trim(),
      brandDisplayName: String(
        raw.brandDisplayName ?? DEFAULT_APPEARANCE_CONFIG.brandDisplayName
      ).trim(),
      colors: {
        primary: String(colors.primary).trim().toUpperCase(),
        secondary: String(colors.secondary).trim().toUpperCase(),
        accent: String(colors.accent).trim().toUpperCase(),
        background: String(colors.background).trim().toUpperCase(),
        text: String(colors.text).trim().toUpperCase(),
        border: String(colors.border).trim().toUpperCase(),
      },
      typography: {
        primaryFont: typography.primaryFont || 'Be Vietnam Pro',
        secondaryFont: typography.secondaryFont || 'JetBrains Mono',
        baseFontSizePx: ([14, 15, 16].includes(Number(typography.baseFontSizePx))
          ? Number(typography.baseFontSizePx)
          : 15) as 14 | 15 | 16,
      },
      content: {
        metaTitle: String(content.metaTitle ?? '').trim(),
        metaDescription: String(content.metaDescription ?? '').trim(),
        homepageAnnouncement: String(content.homepageAnnouncement ?? '').trim(),
        showAnnouncement: Boolean(content.showAnnouncement),
      },
    };

    if (strict) {
      if (!merged.siteName) throw new Error('Vui lòng nhập tên website.');
      if (!merged.brandDisplayName) throw new Error('Vui lòng nhập tên thương hiệu hiển thị.');
      for (const [tokenKey, hexVal] of Object.entries(merged.colors)) {
        if (!HEX_COLOR_REGEX.test(hexVal)) {
          throw new Error(`Mã màu ${tokenKey} (${hexVal}) phải là mã HEX hợp lệ (VD: #0050CD).`);
        }
      }
      if (!merged.content.metaTitle) {
        throw new Error('Vui lòng nhập tiêu đề website.');
      }
    }

    return merged;
  }

  async getAppearanceConfig(): Promise<AppearanceConfig> {
    const raw = await this.readCatalogJson<Partial<AppearanceConfig>>(
      CONFIG_CATALOG_KEYS.APPEARANCE,
      DEFAULT_APPEARANCE_CONFIG
    );
    return this.sanitizeAppearanceConfig(raw, false);
  }

  async updateAppearanceConfig(payload: Partial<AppearanceConfig>): Promise<AppearanceConfig> {
    const before = await this.getAppearanceConfig();
    const validated = this.sanitizeAppearanceConfig(payload, true);
    await this.writeCatalogJson(CONFIG_CATALOG_KEYS.APPEARANCE, validated);
    this.broadcastPortalEvent('system:config_updated', { section: 'appearance', data: validated });
    const diff = computeAuditDiff(
      before as unknown as Record<string, unknown>,
      validated as unknown as Record<string, unknown>
    );
    await auditLogService.recordSafe({
      module: 'SYSTEM_CONFIG',
      action: AuditAction.CONFIG_CHANGE,
      entityType: 'SYSTEM_CONFIG',
      entityKey: 'APPEARANCE',
      status: AuditStatus.SUCCESS,
      summary: 'Cập nhật cấu hình giao diện Website',
      beforeData: diff.before,
      afterData: diff.after,
    });
    return validated;
  }

  // =========================================================
  // 2.4 NOTIFICATION CONFIG
  // =========================================================
  sanitizeNotificationConfig(
    raw: Partial<NotificationConfig>,
    strict = false
  ): NotificationConfig {
    const channels = {
      inAppEnabled: Boolean(raw.channels?.inAppEnabled ?? true),
      emailEnabled: Boolean(raw.channels?.emailEnabled ?? true),
    };

    const incomingMap = new Map<string, Partial<NotificationEventConfig>>();
    if (Array.isArray(raw.events)) {
      for (const ev of raw.events) {
        if (ev?.eventKey) incomingMap.set(ev.eventKey, ev);
      }
    }

    const events: NotificationEventConfig[] = DEFAULT_NOTIFICATION_EVENTS.map((def) => {
      const inc = incomingMap.get(def.eventKey);
      if (!inc) return structuredClone(def);
      const inAppTemplate = {
        title: String(inc.inAppTemplate?.title ?? def.inAppTemplate.title).trim(),
        body: String(inc.inAppTemplate?.body ?? def.inAppTemplate.body).trim(),
      };
      const emailTemplate = {
        subject: String(inc.emailTemplate?.subject ?? def.emailTemplate.subject).trim(),
        body: String(inc.emailTemplate?.body ?? def.emailTemplate.body).trim(),
      };

      if (strict) {
        if (!inAppTemplate.title || !inAppTemplate.body) {
          throw new Error(`Mẫu thông báo In-App của "${def.label}" không được để trống.`);
        }
        if (!emailTemplate.subject || !emailTemplate.body) {
          throw new Error(`Mẫu Email của "${def.label}" không được để trống.`);
        }
      }

      return {
        ...def,
        enabled: Boolean(inc.enabled ?? def.enabled),
        inApp: Boolean(inc.inApp ?? def.inApp),
        email: Boolean(inc.email ?? def.email),
        sendTiming: inc.sendTiming || def.sendTiming,
        customOverride: Boolean(inc.customOverride ?? def.customOverride),
        inAppTemplate,
        emailTemplate,
      };
    });

    return { channels, events };
  }

  async getNotificationConfig(): Promise<NotificationConfig> {
    const raw = await this.readCatalogJson<Partial<NotificationConfig>>(
      CONFIG_CATALOG_KEYS.NOTIFICATION,
      DEFAULT_NOTIFICATION_CONFIG
    );
    return this.sanitizeNotificationConfig(raw, false);
  }

  async updateNotificationConfig(payload: Partial<NotificationConfig>): Promise<NotificationConfig> {
    const before = await this.getNotificationConfig();
    const validated = this.sanitizeNotificationConfig(payload, true);
    await this.writeCatalogJson(CONFIG_CATALOG_KEYS.NOTIFICATION, validated);
    await auditLogService.recordSafe({
      module: 'SYSTEM_CONFIG',
      action: AuditAction.CONFIG_CHANGE,
      entityType: 'SYSTEM_CONFIG',
      entityKey: 'NOTIFICATIONS',
      status: AuditStatus.SUCCESS,
      summary: 'Cập nhật cấu hình thông báo tự động',
      beforeData: {
        channels: before.channels,
        enabledEvents: before.events.filter((e) => e.enabled).map((e) => e.eventKey),
      },
      afterData: {
        channels: validated.channels,
        enabledEvents: validated.events.filter((e) => e.enabled).map((e) => e.eventKey),
      },
    });
    return validated;
  }

  // =========================================================
  // 2.5 MAINTENANCE CONFIG & RUNTIME
  // =========================================================
  sanitizeMaintenanceConfig(raw: Partial<MaintenanceConfig>, strict = false): MaintenanceConfig {
    const notifyBeforeMinutesRaw = Number(
      raw.notifyBeforeMinutes ?? DEFAULT_MAINTENANCE_CONFIG.notifyBeforeMinutes
    );
    const notifyBeforeMinutes = Number.isFinite(notifyBeforeMinutesRaw)
      ? Math.min(1440, Math.max(1, Math.round(notifyBeforeMinutesRaw)))
      : DEFAULT_MAINTENANCE_CONFIG.notifyBeforeMinutes;

    const scheduledStartAt = raw.scheduledStartAt ? String(raw.scheduledStartAt).trim() : null;
    const estimatedEndAt = raw.estimatedEndAt ? String(raw.estimatedEndAt).trim() : null;

    const merged: MaintenanceConfig = {
      enabled: Boolean(raw.enabled ?? DEFAULT_MAINTENANCE_CONFIG.enabled),
      scheduleEnabled: Boolean(raw.scheduleEnabled ?? DEFAULT_MAINTENANCE_CONFIG.scheduleEnabled),
      scheduledStartAt: scheduledStartAt || null,
      estimatedEndAt: estimatedEndAt || null,
      notifyBeforeMinutes,
      autoResumeAtEnd: Boolean(raw.autoResumeAtEnd ?? DEFAULT_MAINTENANCE_CONFIG.autoResumeAtEnd),
      title: String(raw.title ?? DEFAULT_MAINTENANCE_CONFIG.title).trim(),
      message: String(raw.message ?? DEFAULT_MAINTENANCE_CONFIG.message).trim(),
      bannerUrl: raw.bannerUrl === undefined ? DEFAULT_MAINTENANCE_CONFIG.bannerUrl : raw.bannerUrl || null,
      useWorkshopLogo: Boolean(raw.useWorkshopLogo ?? DEFAULT_MAINTENANCE_CONFIG.useWorkshopLogo),
      supportHotline: String(
        raw.supportHotline ?? DEFAULT_MAINTENANCE_CONFIG.supportHotline
      ).trim(),
      supportEmail: String(raw.supportEmail ?? DEFAULT_MAINTENANCE_CONFIG.supportEmail).trim(),
    };

    if (strict) {
      if (!merged.title) throw new Error('Vui lòng nhập tiêu đề thông báo bảo trì.');
      if (!merged.message) throw new Error('Vui lòng nhập nội dung thông báo bảo trì.');
      if (merged.scheduleEnabled) {
        if (!merged.scheduledStartAt || !Number.isFinite(Date.parse(merged.scheduledStartAt))) {
          throw new Error('Vui lòng chọn thời gian bắt đầu bảo trì hợp lệ.');
        }
        if (merged.estimatedEndAt && !Number.isFinite(Date.parse(merged.estimatedEndAt))) {
          throw new Error('Thời gian dự kiến hoàn thành không hợp lệ.');
        }
        if (
          merged.estimatedEndAt &&
          Date.parse(merged.estimatedEndAt) <= Date.parse(merged.scheduledStartAt)
        ) {
          throw new Error('Thời gian dự kiến hoàn thành phải sau thời gian bắt đầu bảo trì.');
        }
      }
    }

    return merged;
  }

  async getMaintenanceConfig(): Promise<MaintenanceConfig> {
    const raw = await this.readCatalogJson<Partial<MaintenanceConfig>>(
      CONFIG_CATALOG_KEYS.MAINTENANCE,
      DEFAULT_MAINTENANCE_CONFIG
    );
    return this.sanitizeMaintenanceConfig(raw, false);
  }

  async getMaintenanceRuntime(now = new Date()): Promise<MaintenanceRuntimeState> {
    const config = await this.getMaintenanceConfig();
    return resolveMaintenanceRuntime(config, now);
  }

  async updateMaintenanceConfig(
    payload: Partial<MaintenanceConfig>
  ): Promise<MaintenanceRuntimeState> {
    const before = await this.getMaintenanceConfig();
    const validated = this.sanitizeMaintenanceConfig(payload, true);
    await this.writeCatalogJson(CONFIG_CATALOG_KEYS.MAINTENANCE, validated);
    const runtime = resolveMaintenanceRuntime(validated, new Date());
    this.broadcastPortalEvent('system:maintenance_state', runtime);
    const diff = computeAuditDiff(
      before as unknown as Record<string, unknown>,
      validated as unknown as Record<string, unknown>
    );
    await auditLogService.recordSafe({
      module: 'SYSTEM_CONFIG',
      action: AuditAction.CONFIG_CHANGE,
      entityType: 'SYSTEM_CONFIG',
      entityKey: 'MAINTENANCE',
      status: AuditStatus.SUCCESS,
      summary: validated.enabled
        ? 'Bật chế độ bảo trì hệ thống'
        : validated.scheduleEnabled
          ? 'Cập nhật lịch hẹn bảo trì hệ thống'
          : 'Tắt / cập nhật cấu hình chế độ bảo trì',
      beforeData: diff.before,
      afterData: diff.after,
    });
    return runtime;
  }
}

export const systemConfigService = new SystemConfigService();

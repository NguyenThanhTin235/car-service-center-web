import api from '@/lib/axios';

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

export const ALLOWED_TEMPLATE_VARIABLES = [
  { key: 'customerName', label: 'Tên khách hàng', sample: 'Nguyễn Văn An' },
  { key: 'workOrderCode', label: 'Mã lệnh sửa chữa', sample: '#WO-2026-1092' },
  { key: 'appointmentDate', label: 'Ngày hẹn', sample: '15/12/2026' },
  { key: 'appointmentTime', label: 'Giờ hẹn', sample: '08:30' },
  { key: 'licensePlate', label: 'Biển số xe', sample: '51H-992.12' },
  { key: 'totalAmount', label: 'Tổng tiền', sample: '1.450.000 ₫' },
  { key: 'advisorName', label: 'Cố vấn phụ trách', sample: 'Trần Minh Khôi' },
  { key: 'workshopHotline', label: 'Hotline xưởng', sample: '1900 6868' },
  { key: 'otpCode', label: 'Mã OTP xác thực', sample: '482910' },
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

export const DEFAULT_NOTIFICATION_CONFIG: NotificationConfig = {
  channels: { inAppEnabled: true, emailEnabled: true },
  events: [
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
  ],
};

export async function fetchWorkshopConfig(): Promise<WorkshopConfig> {
  const res = await api.get('/api/system-config/workshop');
  return res.data?.data || DEFAULT_WORKSHOP_CONFIG;
}

export async function updateWorkshopConfig(payload: WorkshopConfig): Promise<WorkshopConfig> {
  const res = await api.put('/api/system-config/workshop', payload);
  window.dispatchEvent(new CustomEvent('autocare:config-updated', { detail: { section: 'workshop' } }));
  return res.data?.data;
}

export async function fetchAppearanceConfig(): Promise<AppearanceConfig> {
  const res = await api.get('/api/system-config/appearance');
  return res.data?.data || DEFAULT_APPEARANCE_CONFIG;
}

export async function updateAppearanceConfig(payload: AppearanceConfig): Promise<AppearanceConfig> {
  const res = await api.put('/api/system-config/appearance', payload);
  window.dispatchEvent(new CustomEvent('autocare:config-updated', { detail: { section: 'appearance' } }));
  return res.data?.data;
}

export async function fetchNotificationConfig(): Promise<NotificationConfig> {
  const res = await api.get('/api/system-config/notifications');
  return res.data?.data;
}

export async function updateNotificationConfig(
  payload: NotificationConfig
): Promise<NotificationConfig> {
  const res = await api.put('/api/system-config/notifications', payload);
  return res.data?.data;
}

export async function fetchMaintenanceRuntime(): Promise<MaintenanceRuntimeState> {
  const res = await api.get('/api/system-config/maintenance');
  return res.data?.data;
}

export async function updateMaintenanceConfig(
  payload: MaintenanceConfig
): Promise<MaintenanceRuntimeState> {
  const res = await api.put('/api/system-config/maintenance', payload);
  const runtime = res.data?.data as MaintenanceRuntimeState;
  window.dispatchEvent(new CustomEvent('autocare:maintenance-updated', { detail: runtime }));
  return runtime;
}

export async function fetchPublicSystemStatus(): Promise<{
  serverNow: string;
  workshop: WorkshopConfig;
  appearance: AppearanceConfig;
  maintenance: MaintenanceRuntimeState;
} | null> {
  const res = await api.get('/api/public/system-status');
  return res.data?.data || null;
}

export async function uploadSystemAsset(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  try {
    const res = await api.post('/api/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const url = res.data?.data?.url || res.data?.url;
    if (typeof url === 'string' && url.trim()) return url;
  } catch {
    // Fallback to DataURL when upload endpoint is mocked or unavailable in dev preview
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh.'));
    reader.readAsDataURL(file);
  });
}

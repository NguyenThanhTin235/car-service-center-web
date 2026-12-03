import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  DEFAULT_APPEARANCE_CONFIG,
  DEFAULT_MAINTENANCE_CONFIG,
  DEFAULT_NOTIFICATION_CONFIG,
  DEFAULT_WORKSHOP_CONFIG,
  findUnknownTemplateVariables,
  renderNotificationTemplate,
  resolveMaintenanceRuntime,
  SystemConfigService,
} from '../../../src/services/system-config.service';
import { BookingConfigService, DEFAULT_BOOKING_CONFIG } from '../../../src/services/booking-config.service';
import prisma from '../../../src/utils/prisma';

describe('Unit - SystemConfigService & BookingConfig Break Intervals', () => {
  const svc = new SystemConfigService();
  const bookingSvc = new BookingConfigService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('trả về default configs khi chưa có bản ghi trong systemCatalog', async () => {
    vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);

    const [workshop, appearance, notifications, maintenance] = await Promise.all([
      svc.getWorkshopConfig(),
      svc.getAppearanceConfig(),
      svc.getNotificationConfig(),
      svc.getMaintenanceConfig(),
    ]);

    expect(workshop.workshopName).toBe(DEFAULT_WORKSHOP_CONFIG.workshopName);
    expect(appearance.colors.primary).toBe(DEFAULT_APPEARANCE_CONFIG.colors.primary);
    expect(notifications.events).toHaveLength(11);
    expect(maintenance.enabled).toBe(false);
  });

  it('validate WorkshopConfig: chặn mã số thuế sai hoặc giờ nghỉ giữa ca nằm ngoài giờ mở cửa', () => {
    expect(() =>
      svc.sanitizeWorkshopConfig({ ...DEFAULT_WORKSHOP_CONFIG, taxCode: '123' }, true)
    ).toThrow('Mã số thuế');

    expect(() =>
      svc.sanitizeWorkshopConfig(
        {
          ...DEFAULT_WORKSHOP_CONFIG,
          openTime: '08:00',
          closeTime: '17:00',
          hasBreakTime: true,
          breakStart: '12:00',
          breakEnd: '18:00',
        },
        true
      )
    ).toThrow('Thời gian nghỉ giữa ca');
  });

  it('validate AppearanceConfig: chặn mã HEX không hợp lệ', () => {
    expect(() =>
      svc.sanitizeAppearanceConfig(
        {
          ...DEFAULT_APPEARANCE_CONFIG,
          colors: { ...DEFAULT_APPEARANCE_CONFIG.colors, primary: 'blue' },
        },
        true
      )
    ).toThrow('Mã màu primary');
  });

  it('validate BookingConfigService: chặn slot nằm trong khoảng nghỉ giữa ca', () => {
    expect(() =>
      bookingSvc.sanitizeAndValidate(
        {
          ...DEFAULT_BOOKING_CONFIG,
          timeSlots: ['08:00', '12:30', '14:00'],
          breakIntervals: [{ start: '12:00', end: '13:30' }],
        },
        true
      )
    ).toThrow('Khung giờ 12:30 nằm trong thời gian nghỉ giữa ca (12:00 - 13:30)');

    const validCfg = bookingSvc.sanitizeAndValidate(
      {
        ...DEFAULT_BOOKING_CONFIG,
        timeSlots: ['08:00', '14:00'],
        breakIntervals: [{ start: '12:00', end: '13:30' }],
      },
      true
    );

    expect(() => bookingSvc.validateTimeAgainstConfig('12:15', validCfg)).toThrow(
      'nằm trong thời gian nghỉ giữa ca'
    );
  });

  it('phát hiện biến động lạ và render template thông báo an toàn HTML', () => {
    const unknown = findUnknownTemplateVariables('Xin chào {{customerName}}, mã {{unknownVar}}');
    expect(unknown).toEqual(['unknownVar']);

    const rendered = renderNotificationTemplate(
      'Khách {{customerName}} - Xe {{licensePlate}}',
      { customerName: '<script>alert(1)</script>', licensePlate: '51H-992.12' },
      true
    );
    expect(rendered).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(rendered).toContain('51H-992.12');
    expect(DEFAULT_NOTIFICATION_CONFIG.events.some((e) => e.eventKey === 'QC_FAILED')).toBe(true);
  });

  it('resolveMaintenanceRuntime chuyển đúng 4 trạng thái: ONLINE -> SCHEDULED -> PRE_MAINTENANCE_WARNING -> MAINTENANCE -> ONLINE', () => {
    const baseTime = new Date('2026-12-01T10:00:00.000Z');
    const scheduledStartAt = new Date(baseTime.getTime() + 20 * 60_000).toISOString(); // +20m
    const estimatedEndAt = new Date(baseTime.getTime() + 80 * 60_000).toISOString(); // +80m

    const cfg = {
      ...DEFAULT_MAINTENANCE_CONFIG,
      enabled: false,
      scheduleEnabled: true,
      scheduledStartAt,
      estimatedEndAt,
      notifyBeforeMinutes: 15,
      autoResumeAtEnd: true,
    };

    // 1. Còn 20 phút (> 15 phút): SCHEDULED
    const s1 = resolveMaintenanceRuntime(cfg, baseTime);
    expect(s1.status).toBe('SCHEDULED');
    expect(s1.isInWarningWindow).toBe(false);
    expect(s1.isEffectiveMaintenance).toBe(false);

    // 2. Còn 10 phút (<= 15 phút): PRE_MAINTENANCE_WARNING
    const s2 = resolveMaintenanceRuntime(cfg, new Date(baseTime.getTime() + 10 * 60_000));
    expect(s2.status).toBe('PRE_MAINTENANCE_WARNING');
    expect(s2.isInWarningWindow).toBe(true);
    expect(s2.isEffectiveMaintenance).toBe(false);
    expect(s2.remainingSecondsToStart).toBe(600);

    // 3. Đã qua giờ bắt đầu (+25m): MAINTENANCE
    const s3 = resolveMaintenanceRuntime(cfg, new Date(baseTime.getTime() + 25 * 60_000));
    expect(s3.status).toBe('MAINTENANCE');
    expect(s3.isEffectiveMaintenance).toBe(true);

    // 4. Đã qua giờ dự kiến kết thúc (+85m) với autoResumeAtEnd=true: ONLINE
    const s4 = resolveMaintenanceRuntime(cfg, new Date(baseTime.getTime() + 85 * 60_000));
    expect(s4.status).toBe('ONLINE');
    expect(s4.isEffectiveMaintenance).toBe(false);
  });
});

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

// ============================================================================
// Merged from: tests/unit/admin/system-config-service.spec.ts
// ============================================================================
describe('Unit - SystemConfigService & BookingConfig Break Intervals', () => {
  const svc = new SystemConfigService();
  const bookingSvc = new BookingConfigService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("[AT-UT-095][UC-57] trả về default configs khi chưa có bản ghi trong systemCatalog", async () => {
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

  it("[AT-UT-096][UC-57] validate WorkshopConfig: chặn mã số thuế sai hoặc giờ nghỉ giữa ca nằm ngoài giờ mở cửa", () => {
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

  it("[AT-UT-097][UC-57] validate AppearanceConfig: chặn mã HEX không hợp lệ", () => {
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

  it("[AT-UT-098][UC-57] validate BookingConfigService: chặn slot nằm trong khoảng nghỉ giữa ca", () => {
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

  it("[AT-UT-099][UC-57] phát hiện biến động lạ và render template thông báo an toàn HTML", () => {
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

  it("[AT-UT-100][UC-57] resolveMaintenanceRuntime chuyển đúng 4 trạng thái: ONLINE -> SCHEDULED -> PRE_MAINTENANCE_WARNING -> MAINTENANCE -> ONLINE", () => {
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

// ============================================================================
// Merged from: tests/unit/admin/booking-config-service.spec.ts
// ============================================================================
describe('Unit - BookingConfigService (Admin Dynamic Appointment Schedule)', () => {
  const svc = new BookingConfigService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("[AT-UT-101][UC-57] trả về DEFAULT_BOOKING_CONFIG (nghỉ Chủ nhật, lễ tân không được đặt CN) khi chưa có bản ghi cấu hình", async () => {
    vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);

    const config = await svc.getConfig();
    expect(config.allowedWeekdays).toEqual([1, 2, 3, 4, 5, 6]);
    expect(config.allowStaffOnClosedDays).toBe(false);
    expect(config.timeSlots.length).toBeGreaterThan(0);

    // Chủ nhật 2027-12-05 bị chặn với cả khách hàng và lễ tân khi allowStaffOnClosedDays = false
    expect(() =>
      svc.validateDateAgainstConfig('2027-12-05', config, { isStaff: true, actionVerb: 'đặt' })
    ).toThrow('Xưởng nghỉ Chủ nhật');
  });

  it("[AT-UT-102][UC-57] cho phép Admin bật lịch làm việc Chủ nhật hoặc thêm khung giờ tùy chỉnh & giới hạn slot", () => {
    const nextSun = new Date();
    nextSun.setDate(nextSun.getDate() + ((7 - nextSun.getDay()) % 7 || 7));
    const nextSunStr = `${nextSun.getFullYear()}-${String(nextSun.getMonth() + 1).padStart(2, '0')}-${String(
      nextSun.getDate()
    ).padStart(2, '0')}`;

    const holiday = new Date(nextSun);
    holiday.setDate(holiday.getDate() + 1);
    const holidayStr = `${holiday.getFullYear()}-${String(holiday.getMonth() + 1).padStart(2, '0')}-${String(
      holiday.getDate()
    ).padStart(2, '0')}`;

    const custom = svc.sanitizeAndValidate(
      {
        allowedWeekdays: [0, 1, 2, 3, 4, 5, 6],
        openTime: '07:30',
        closeTime: '18:00',
        timeSlots: ['07:30', '11:30', '17:30'],
        enforceSlotWhitelist: true,
        minLeadMinutes: 30,
        maxAdvanceDays: 45,
        maxBookingsPerSlot: 4,
        closedDates: [holidayStr],
      },
      true
    );

    // Chủ nhật được phép khi Admin bật 0 trong allowedWeekdays
    expect(() => svc.validateDateAgainstConfig(nextSunStr, custom, { isStaff: false })).not.toThrow();

    // Ngày nghỉ lễ bị chặn
    expect(() => svc.validateDateAgainstConfig(holidayStr, custom, { isStaff: true })).toThrow(
      `Xưởng tạm nghỉ vào ngày ${holidayStr}`
    );

    // Enforce whitelist khung giờ
    expect(svc.validateTimeAgainstConfig('11:30', custom)).toEqual({
      hour: 11,
      minute: 30,
      normalized: '11:30',
    });
    expect(() => svc.validateTimeAgainstConfig('10:00', custom)).toThrow(
      'không nằm trong danh sách khung giờ tiếp nhận'
    );
  });

  it("[AT-UT-103][UC-57] chặn lưu cấu hình không hợp lệ (openTime >= closeTime hoặc slot nằm ngoài giờ mở cửa)", () => {
    expect(() =>
      svc.sanitizeAndValidate(
        {
          ...DEFAULT_BOOKING_CONFIG,
          openTime: '17:00',
          closeTime: '08:00',
        },
        true
      )
    ).toThrow('Giờ mở cửa phải nhỏ hơn giờ đóng cửa');

    expect(() =>
      svc.sanitizeAndValidate(
        {
          ...DEFAULT_BOOKING_CONFIG,
          openTime: '08:00',
          closeTime: '17:00',
          timeSlots: ['18:30'],
        },
        true
      )
    ).toThrow('nằm ngoài giờ hoạt động');
  });
});

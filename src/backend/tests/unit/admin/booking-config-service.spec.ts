import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BookingConfigService, DEFAULT_BOOKING_CONFIG } from '../../../src/services/booking-config.service';
import prisma from '../../../src/utils/prisma';

describe('Unit - BookingConfigService (Admin Dynamic Appointment Schedule)', () => {
  const svc = new BookingConfigService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('trả về DEFAULT_BOOKING_CONFIG (nghỉ Chủ nhật, lễ tân không được đặt CN) khi chưa có bản ghi cấu hình', async () => {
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

  it('cho phép Admin bật lịch làm việc Chủ nhật hoặc thêm khung giờ tùy chỉnh & giới hạn slot', () => {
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

  it('chặn lưu cấu hình không hợp lệ (openTime >= closeTime hoặc slot nằm ngoài giờ mở cửa)', () => {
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

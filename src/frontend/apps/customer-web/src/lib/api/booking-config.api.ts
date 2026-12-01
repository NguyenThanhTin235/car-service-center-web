import api from '@/lib/axios';

export interface BookingScheduleConfig {
  allowedWeekdays: number[];
  allowStaffOnClosedDays: boolean;
  openTime: string;
  closeTime: string;
  timeSlots: string[];
  enforceSlotWhitelist: boolean;
  minLeadMinutes: number;
  maxAdvanceDays: number;
  maxBookingsPerSlot: number;
  closedDates: string[];
}

export const DEFAULT_BOOKING_CONFIG: BookingScheduleConfig = {
  allowedWeekdays: [1, 2, 3, 4, 5, 6],
  allowStaffOnClosedDays: false,
  openTime: '08:00',
  closeTime: '17:00',
  timeSlots: [
    '08:00',
    '08:30',
    '09:00',
    '09:30',
    '10:00',
    '10:30',
    '13:30',
    '14:00',
    '14:30',
    '15:00',
    '16:00',
  ],
  enforceSlotWhitelist: false,
  minLeadMinutes: 0,
  maxAdvanceDays: 0,
  maxBookingsPerSlot: 0,
  closedDates: [],
};

export interface PublicBookingConfigResponse {
  config: BookingScheduleConfig;
  slotCounts: Record<string, number>;
}

export async function fetchPublicBookingConfig(dateStr?: string): Promise<PublicBookingConfigResponse> {
  const res = await api.get('/api/public/booking-config', {
    params: dateStr ? { date: dateStr } : undefined,
  });
  const payload = res.data?.data;
  return {
    config: payload?.config || DEFAULT_BOOKING_CONFIG,
    slotCounts: payload?.slotCounts || {},
  };
}

export function isDateClosedForBooking(
  date: Date,
  config: BookingScheduleConfig
): { closed: boolean; reason?: string } {
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;

  if (config.closedDates.includes(dateStr)) {
    return { closed: true, reason: `Xưởng tạm nghỉ vào ngày ${dateStr}.` };
  }

  const day = date.getDay();
  if (!config.allowedWeekdays.includes(day)) {
    if (day === 0) {
      return { closed: true, reason: 'Xưởng nghỉ Chủ nhật, vui lòng chọn ngày làm việc khác.' };
    }
    return { closed: true, reason: 'Xưởng không nhận lịch hẹn vào ngày đã chọn.' };
  }

  if (config.maxAdvanceDays > 0) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = Math.floor((targetStart.getTime() - todayStart.getTime()) / 86_400_000);
    if (diffDays > config.maxAdvanceDays) {
      return {
        closed: true,
        reason: `Chỉ cho phép đặt lịch trước tối đa ${config.maxAdvanceDays} ngày.`,
      };
    }
  }

  return { closed: false };
}

export function findNextOpenBookingDate(fromDate: Date, config: BookingScheduleConfig): Date {
  const candidate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  if (candidate < todayStart) {
    candidate.setTime(todayStart.getTime());
  }
  for (let i = 0; i < 60; i++) {
    if (!isDateClosedForBooking(candidate, config).closed) {
      return candidate;
    }
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate;
}

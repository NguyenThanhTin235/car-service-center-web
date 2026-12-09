import prisma from '../utils/prisma';
import { auditLogService } from './audit-log.service';
import { computeAuditDiff } from '../utils/audit-sanitizer.util';
import { AuditAction, AuditStatus } from '@prisma/client';

export interface BookingScheduleConfig {
  /** Các thứ trong tuần cho phép đặt lịch: 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7 */
  allowedWeekdays: number[];
  /** Cho phép nhân viên lễ tân/cố vấn đặt lịch vào ngày nghỉ trong tuần */
  allowStaffOnClosedDays: boolean;
  /** Giờ mở cửa nhận lịch (HH:mm) */
  openTime: string;
  /** Giờ đóng cửa nhận lịch (HH:mm) */
  closeTime: string;
  /** Danh sách các khung giờ gợi ý / cho phép đặt lịch (HH:mm) */
  timeSlots: string[];
  /** Bắt buộc chỉ được đặt đúng các khung giờ nằm trong timeSlots */
  enforceSlotWhitelist: boolean;
  /** Thời gian đặt trước tối thiểu tính bằng phút so với thời điểm hiện tại */
  minLeadMinutes: number;
  /** Số ngày tối đa cho phép đặt lịch trước (0 = không giới hạn) */
  maxAdvanceDays: number;
  /** Số lịch hẹn tối đa trên mỗi khung giờ (0 = không giới hạn) */
  maxBookingsPerSlot: number;
  /** Danh sách ngày nghỉ lễ / đóng cửa xưởng định dạng YYYY-MM-DD */
  closedDates: string[];
  /** Các khoảng thời gian nghỉ giữa ca trong ngày (VD: [{ start: '12:00', end: '13:30' }]) */
  breakIntervals?: Array<{ start: string; end: string }>;
}

export const BOOKING_CONFIG_CATALOG_NAME = '__BOOKING_CONFIG__';

export const DEFAULT_BOOKING_CONFIG: BookingScheduleConfig = {
  allowedWeekdays: [1, 2, 3, 4, 5, 6],
  allowStaffOnClosedDays: false,
  openTime: '08:00',
  closeTime: '17:00',
  timeSlots: [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '13:30', '14:00', '14:30', '15:00', '16:00',
  ],
  enforceSlotWhitelist: false,
  minLeadMinutes: 0,
  maxAdvanceDays: 0,
  maxBookingsPerSlot: 0,
  closedDates: [],
  breakIntervals: [],
};

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_YYYYMMDD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const WEEKDAY_LABELS_VI: Record<number, string> = {
  0: 'Chủ nhật',
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
};

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function normalizeTimeStr(hhmm: string): string {
  const parts = String(hhmm || '').trim().split(':');
  if (parts.length < 2) return '';
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return '';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatHourDisplay(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h)}:${m}`;
}

export class BookingConfigService {
  sanitizeAndValidate(raw: Partial<BookingScheduleConfig>, strict = false): BookingScheduleConfig {
    const openTime = raw.openTime !== undefined ? normalizeTimeStr(raw.openTime) : DEFAULT_BOOKING_CONFIG.openTime;
    const closeTime = raw.closeTime !== undefined ? normalizeTimeStr(raw.closeTime) : DEFAULT_BOOKING_CONFIG.closeTime;

    if (!TIME_HHMM_REGEX.test(openTime) || !TIME_HHMM_REGEX.test(closeTime)) {
      if (strict) throw new Error('Giờ mở cửa và giờ đóng cửa phải đúng định dạng HH:mm.');
    }

    const finalOpen = TIME_HHMM_REGEX.test(openTime) ? openTime : DEFAULT_BOOKING_CONFIG.openTime;
    const finalClose = TIME_HHMM_REGEX.test(closeTime) ? closeTime : DEFAULT_BOOKING_CONFIG.closeTime;

    if (toMinutes(finalOpen) >= toMinutes(finalClose)) {
      if (strict) throw new Error('Giờ mở cửa phải nhỏ hơn giờ đóng cửa.');
    }

    let allowedWeekdays = Array.isArray(raw.allowedWeekdays)
      ? Array.from(
          new Set(
            raw.allowedWeekdays
              .map((d) => Number(d))
              .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
          )
        ).sort((a, b) => a - b)
      : [...DEFAULT_BOOKING_CONFIG.allowedWeekdays];

    if (allowedWeekdays.length === 0) {
      if (strict) throw new Error('Phải chọn ít nhất 1 ngày làm việc trong tuần.');
      allowedWeekdays = [...DEFAULT_BOOKING_CONFIG.allowedWeekdays];
    }

    let timeSlots: string[];
    if (Array.isArray(raw.timeSlots)) {
      const normalizedSlots = raw.timeSlots.map((s) => normalizeTimeStr(s)).filter(Boolean);
      if (strict && normalizedSlots.length === 0) {
        throw new Error('Phải cấu hình ít nhất 1 khung giờ nhận lịch hẹn.');
      }
      if (strict) {
        const outOfRange = normalizedSlots.find(
          (slot) => toMinutes(slot) < toMinutes(finalOpen) || toMinutes(slot) > toMinutes(finalClose)
        );
        if (outOfRange) {
          throw new Error(
            `Khung giờ ${outOfRange} nằm ngoài giờ hoạt động (${finalOpen} - ${finalClose}).`
          );
        }
      }
      timeSlots = Array.from(new Set(normalizedSlots)).sort((a, b) => toMinutes(a) - toMinutes(b));
    } else {
      timeSlots = [...DEFAULT_BOOKING_CONFIG.timeSlots];
    }

    const minLeadMinutes = Number(raw.minLeadMinutes ?? DEFAULT_BOOKING_CONFIG.minLeadMinutes);
    const maxAdvanceDays = Number(raw.maxAdvanceDays ?? DEFAULT_BOOKING_CONFIG.maxAdvanceDays);
    const maxBookingsPerSlot = Number(raw.maxBookingsPerSlot ?? DEFAULT_BOOKING_CONFIG.maxBookingsPerSlot);

    if (strict) {
      if (Number.isNaN(minLeadMinutes) || minLeadMinutes < 0 || minLeadMinutes > 10080) {
        throw new Error('Thời gian đặt trước tối thiểu phải từ 0 đến 10.080 phút.');
      }
      if (Number.isNaN(maxAdvanceDays) || maxAdvanceDays < 0 || maxAdvanceDays > 365) {
        throw new Error('Số ngày cho phép đặt trước tối đa phải từ 0 đến 365 ngày.');
      }
      if (Number.isNaN(maxBookingsPerSlot) || maxBookingsPerSlot < 0 || maxBookingsPerSlot > 100) {
        throw new Error('Giới hạn số lịch hẹn mỗi khung giờ phải từ 0 đến 100.');
      }
    }

    const closedDates = Array.isArray(raw.closedDates)
      ? Array.from(
          new Set(
            raw.closedDates
              .map((d) => String(d || '').trim().substring(0, 10))
              .filter((d) => DATE_YYYYMMDD_REGEX.test(d))
          )
        ).sort()
      : [];

    const breakIntervals: Array<{ start: string; end: string }> = [];
    if (Array.isArray(raw.breakIntervals)) {
      for (const item of raw.breakIntervals) {
        const start = normalizeTimeStr(item?.start || '');
        const end = normalizeTimeStr(item?.end || '');
        if (!TIME_HHMM_REGEX.test(start) || !TIME_HHMM_REGEX.test(end)) {
          if (strict) throw new Error('Thời gian nghỉ giữa ca phải đúng định dạng HH:mm.');
          continue;
        }
        if (toMinutes(start) >= toMinutes(end)) {
          if (strict) throw new Error(`Giờ bắt đầu nghỉ (${start}) phải nhỏ hơn giờ kết thúc (${end}).`);
          continue;
        }
        if (toMinutes(start) < toMinutes(finalOpen) || toMinutes(end) > toMinutes(finalClose)) {
          if (strict) {
            throw new Error(
              `Thời gian nghỉ giữa ca (${start} - ${end}) phải nằm trong giờ hoạt động (${finalOpen} - ${finalClose}).`
            );
          }
          continue;
        }
        breakIntervals.push({ start, end });
      }
      breakIntervals.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    }

    if (strict && breakIntervals.length > 0) {
      for (const slot of timeSlots) {
        const slotMins = toMinutes(slot);
        const hit = breakIntervals.find(
          (b) => slotMins >= toMinutes(b.start) && slotMins < toMinutes(b.end)
        );
        if (hit) {
          throw new Error(
            `Khung giờ ${slot} nằm trong thời gian nghỉ giữa ca (${hit.start} - ${hit.end}).`
          );
        }
      }
    }

    return {
      allowedWeekdays,
      allowStaffOnClosedDays: Boolean(raw.allowStaffOnClosedDays ?? DEFAULT_BOOKING_CONFIG.allowStaffOnClosedDays),
      openTime: finalOpen,
      closeTime: finalClose,
      timeSlots: timeSlots.length > 0 ? timeSlots : [...DEFAULT_BOOKING_CONFIG.timeSlots],
      enforceSlotWhitelist: Boolean(raw.enforceSlotWhitelist ?? DEFAULT_BOOKING_CONFIG.enforceSlotWhitelist),
      minLeadMinutes: Math.max(0, Math.round(Number.isNaN(minLeadMinutes) ? 0 : minLeadMinutes)),
      maxAdvanceDays: Math.max(0, Math.round(Number.isNaN(maxAdvanceDays) ? 0 : maxAdvanceDays)),
      maxBookingsPerSlot: Math.max(0, Math.round(Number.isNaN(maxBookingsPerSlot) ? 0 : maxBookingsPerSlot)),
      closedDates,
      breakIntervals,
    };
  }

  async getConfig(): Promise<BookingScheduleConfig> {
    try {
      const catalogModel = (prisma as unknown as { systemCatalog?: typeof prisma.systemCatalog })?.systemCatalog;
      if (!catalogModel || typeof catalogModel.findFirst !== 'function') {
        return { ...DEFAULT_BOOKING_CONFIG };
      }

      const row = await catalogModel.findFirst({
        where: {
          catalog_type: 'TERMS',
          name: BOOKING_CONFIG_CATALOG_NAME,
        },
      });

      if (!row || !row.description) {
        return { ...DEFAULT_BOOKING_CONFIG };
      }

      const parsed = JSON.parse(row.description);
      return this.sanitizeAndValidate(parsed, false);
    } catch {
      return { ...DEFAULT_BOOKING_CONFIG };
    }
  }

  async updateConfig(payload: Partial<BookingScheduleConfig>): Promise<BookingScheduleConfig> {
    const before = await this.getConfig();
    const validated = this.sanitizeAndValidate(payload, true);
    const serialized = JSON.stringify(validated);

    const existing = await prisma.systemCatalog.findFirst({
      where: {
        catalog_type: 'TERMS',
        name: BOOKING_CONFIG_CATALOG_NAME,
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
          name: BOOKING_CONFIG_CATALOG_NAME,
          description: serialized,
          is_active: true,
          sort_order: 9999,
        },
      });
    }

    const diff = computeAuditDiff(
      before as unknown as Record<string, unknown>,
      validated as unknown as Record<string, unknown>
    );
    await auditLogService.recordSafe({
      module: 'SYSTEM_CONFIG',
      action: AuditAction.CONFIG_CHANGE,
      entityType: 'SYSTEM_CONFIG',
      entityKey: 'BOOKING',
      status: AuditStatus.SUCCESS,
      summary: 'Cập nhật thiết lập đặt lịch hẹn',
      beforeData: diff.before,
      afterData: diff.after,
    });

    return validated;
  }

  async getSlotOccupancyForDate(rawDateStr?: string): Promise<Record<string, number>> {
    if (!rawDateStr || !DATE_YYYYMMDD_REGEX.test(rawDateStr)) return {};
    try {
      const appointmentModel = (prisma as unknown as { appointment?: typeof prisma.appointment })?.appointment;
      if (!appointmentModel || typeof appointmentModel.findMany !== 'function') {
        return {};
      }
      const startOfDay = new Date(`${rawDateStr}T00:00:00.000Z`);
      const endOfDay = new Date(`${rawDateStr}T23:59:59.999Z`);
      const rows = await appointmentModel.findMany({
        where: {
          scheduled_date: { gte: startOfDay, lte: endOfDay },
          status: { in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED'] },
        },
        select: { scheduled_time: true },
      });
      if (!Array.isArray(rows)) return {};
      const counts: Record<string, number> = {};
      for (const r of rows) {
        if (!r?.scheduled_time) continue;
        const slot = new Date(r.scheduled_time).toISOString().substring(11, 16);
        counts[slot] = (counts[slot] || 0) + 1;
      }
      return counts;
    } catch {
      return {};
    }
  }

  validateDateAgainstConfig(
    rawDateStr: string,
    config: BookingScheduleConfig,
    options: { isStaff?: boolean; actionVerb?: 'đặt' | 'dời' } = {}
  ): void {
    const verb = options.actionVerb || 'đặt';
    const reqDate = new Date(`${rawDateStr}T00:00:00.000Z`);
    const weekday = reqDate.getUTCDay();

    if (config.closedDates.includes(rawDateStr)) {
      throw new Error(`Xưởng tạm nghỉ vào ngày ${rawDateStr}, không thể ${verb} lịch hẹn vào ngày này.`);
    }

    const isAllowedDay =
      config.allowedWeekdays.includes(weekday) ||
      (Boolean(options.isStaff) && config.allowStaffOnClosedDays);

    if (!isAllowedDay) {
      if (weekday === 0) {
        throw new Error(
          `Xưởng nghỉ Chủ nhật, không thể ${verb} lịch hẹn vào ngày này. Vui lòng chọn từ Thứ 2 đến Thứ 7.`
        );
      }
      throw new Error(
        `Xưởng không nhận lịch hẹn vào ${WEEKDAY_LABELS_VI[weekday] || 'ngày này'}. Vui lòng chọn ngày làm việc khác.`
      );
    }

    if (config.maxAdvanceDays > 0) {
      const now = new Date();
      const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const targetUtc = reqDate.getTime();
      const diffDays = Math.floor((targetUtc - todayUtc) / 86_400_000);
      if (diffDays > config.maxAdvanceDays) {
        throw new Error(`Chỉ cho phép ${verb} lịch hẹn trước tối đa ${config.maxAdvanceDays} ngày.`);
      }
    }
  }

  validateTimeAgainstConfig(timeStr: string, config: BookingScheduleConfig): { hour: number; minute: number; normalized: string } {
    const normalized = normalizeTimeStr(timeStr);
    if (!normalized) {
      throw new Error('Định dạng giờ hẹn không hợp lệ (HH:mm).');
    }
    const [hour, minute] = normalized.split(':').map(Number);
    const mins = hour * 60 + minute;
    const openMins = toMinutes(config.openTime);
    const closeMins = toMinutes(config.closeTime);

    if (mins < openMins || mins > closeMins) {
      throw new Error(
        `Chỉ có thể đặt lịch trong giờ hành chính (${formatHourDisplay(config.openTime)} - ${formatHourDisplay(config.closeTime)})`
      );
    }

    if (Array.isArray(config.breakIntervals) && config.breakIntervals.length > 0) {
      const hit = config.breakIntervals.find(
        (b) => mins >= toMinutes(b.start) && mins < toMinutes(b.end)
      );
      if (hit) {
        throw new Error(
          `Khung giờ ${normalized} nằm trong thời gian nghỉ giữa ca (${hit.start} - ${hit.end}).`
        );
      }
    }

    if (config.enforceSlotWhitelist && config.timeSlots.length > 0 && !config.timeSlots.includes(normalized)) {
      throw new Error(
        `Khung giờ ${normalized} không nằm trong danh sách khung giờ tiếp nhận của xưởng (${config.timeSlots.join(', ')}).`
      );
    }

    return { hour, minute, normalized };
  }
}

export const bookingConfigService = new BookingConfigService();

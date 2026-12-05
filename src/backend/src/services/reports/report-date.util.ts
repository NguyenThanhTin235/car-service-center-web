const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_REPORT_RANGE_DAYS = 366;
export type ReportGranularity = 'day' | 'week' | 'month';

export class ReportError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly errorCode: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ReportError';
  }
}

export interface ReportPeriodBounds {
  startDate: string;
  endDate: string;
  startUtc: Date;
  endExclusiveUtc: Date;
}

export interface ReportDateRange extends ReportPeriodBounds {
  timezone: 'Asia/Ho_Chi_Minh';
  dayCount: number;
  previousPeriod: ReportPeriodBounds;
  isClosedHistorical: boolean;
}

function utcCalendarDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, monthIndex, day);
  return date;
}

function parseDateOnly(value: string, field: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new ReportError(400, 'INVALID_REPORT_PERIOD', `${field} phải đúng định dạng YYYY-MM-DD.`, { field });
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = utcCalendarDate(year, month - 1, day);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new ReportError(400, 'INVALID_REPORT_PERIOD', `${field} không phải ngày lịch hợp lệ.`, { field });
  }
  return parsed;
}

function toDateKey(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayStartUtc(date: Date): Date {
  const vnDate = new Date(date.getTime() + VN_OFFSET_MS);
  return new Date(
    utcCalendarDate(vnDate.getUTCFullYear(), vnDate.getUTCMonth(), vnDate.getUTCDate()).getTime() - VN_OFFSET_MS
  );
}

function periodBounds(startDay: Date, endDay: Date): ReportPeriodBounds {
  const nextDay = new Date(endDay.getTime() + DAY_MS);
  return {
    startDate: toDateKey(startDay),
    endDate: toDateKey(endDay),
    startUtc: new Date(startDay.getTime() - VN_OFFSET_MS),
    endExclusiveUtc: new Date(nextDay.getTime() - VN_OFFSET_MS),
  };
}

export function parseReportDateRange(
  startDate?: string,
  endDate?: string,
  now: Date = new Date()
): ReportDateRange {
  const todayKey = formatVnDateKey(now);
  const resolvedStart = startDate ?? `${todayKey.slice(0, 7)}-01`;
  const resolvedEnd = endDate ?? todayKey;
  const startDay = parseDateOnly(resolvedStart, 'startDate');
  const endDay = parseDateOnly(resolvedEnd, 'endDate');

  if (startDay.getTime() > endDay.getTime()) {
    throw new ReportError(400, 'INVALID_REPORT_PERIOD', 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.');
  }

  const dayCount = Math.floor((endDay.getTime() - startDay.getTime()) / DAY_MS) + 1;
  if (dayCount > MAX_REPORT_RANGE_DAYS) {
    throw new ReportError(400, 'INVALID_REPORT_PERIOD', `Khoảng thời gian tối đa là ${MAX_REPORT_RANGE_DAYS} ngày.`, {
      maxDays: MAX_REPORT_RANGE_DAYS,
    });
  }

  const currentPeriod = periodBounds(startDay, endDay);
  const previousEndDay = new Date(startDay.getTime() - DAY_MS);
  const previousStartDay = new Date(previousEndDay.getTime() - (dayCount - 1) * DAY_MS);

  return {
    ...currentPeriod,
    timezone: 'Asia/Ho_Chi_Minh',
    dayCount,
    previousPeriod: periodBounds(previousStartDay, previousEndDay),
    isClosedHistorical: currentPeriod.endExclusiveUtc.getTime() <= dayStartUtc(now).getTime(),
  };
}

export function formatVnDateKey(date: Date): string {
  return toDateKey(new Date(date.getTime() + VN_OFFSET_MS));
}

export function formatVnBucketKey(date: Date, granularity: ReportGranularity): string {
  const dateKey = formatVnDateKey(date);
  if (granularity === 'day') return dateKey;
  const vnDate = parseDateOnly(dateKey, 'date');
  if (granularity === 'month') return dateKey.slice(0, 7);

  const weekday = vnDate.getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;
  vnDate.setUTCDate(vnDate.getUTCDate() - daysSinceMonday);
  return toDateKey(vnDate);
}

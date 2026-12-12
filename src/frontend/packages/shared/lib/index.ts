const vndFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('vi-VN');

export function formatVND(value: number, compact = false): string {
  if (isNaN(value)) return '0 ₫';

  if (compact) {
    if (Math.abs(value) >= 1_000_000_000) {
      const billions = (value / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '');
      return `${billions} tỷ ₫`;
    }
    if (Math.abs(value) >= 1_000_000) {
      const millions = (value / 1_000_000).toFixed(1).replace(/\.?0+$/, '');
      return `${millions} tr ₫`;
    }
  }

  return vndFormatter.format(value);
}

export function formatVnd(value?: string | number | null, suffix = ' đ'): string {
  if (value === null || value === undefined || value === '') return `0${suffix}`;
  const num = Number(value);
  if (!Number.isFinite(num)) return `0${suffix}`;
  return `${num.toLocaleString('vi-VN')}${suffix}`;
}

export function formatNumber(value: number): string {
  if (isNaN(value)) return '0';
  return numberFormatter.format(value);
}

export const FUEL_LEVEL_LABELS: Record<string, string> = {
  EMPTY: 'Bình rỗng (E)',
  QUARTER: '1/4 bình',
  ONE_QUARTER: '1/4 bình',
  HALF: '1/2 bình',
  THREE_QUARTER: '3/4 bình',
  THREE_QUARTERS: '3/4 bình',
  FULL: 'Đầy bình (F)',
};

export function formatFuelLevel(level?: string | null, fallback = 'Theo xe'): string {
  if (!level) return fallback;
  const key = level.trim().toUpperCase();
  return FUEL_LEVEL_LABELS[key] || level;
}

export const VEHICLE_SIZE_LABELS: Record<string, string> = {
  SMALL: 'Nhỏ',
  MEDIUM: 'Trung bình',
  LARGE: 'Lớn',
  EXTRA_LARGE: 'SUV / Xe 7 chỗ cỡ lớn',
  SUV: 'SUV / Crossover',
  TRUCK: 'Bán tải',
  XL: 'Cỡ lớn',
};

export function formatVehicleSize(size?: string | null, fallback = 'Tiêu chuẩn'): string {
  if (!size) return fallback;
  const key = size.trim().toUpperCase();
  return VEHICLE_SIZE_LABELS[key] || size;
}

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
  breakIntervals?: Array<{ start: string; end: string }>;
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
  breakIntervals: [],
};

export interface PublicBookingConfigResponse {
  config: BookingScheduleConfig;
  slotCounts: Record<string, number>;
}

export interface VehicleAppointmentLike {
  status: string;
  vehicle_id?: number | string | null;
  vehicle?: { id?: number | string | null } | null;
  scheduled_date: string | Date;
}

const ACTIVE_VEHICLE_BOOKING_STATUSES = new Set([
  'REQUESTED',
  'CONFIRMED',
  'RESCHEDULED',
  'ARRIVED',
]);

export function formatLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export function formatDisplayDateVi(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

export function isDateClosedForBooking(
  date: Date,
  config: BookingScheduleConfig,
  isStaff = false,
  now: Date = new Date()
): { closed: boolean; reason?: string } {
  const dateStr = formatLocalDateKey(date);

  if (config.closedDates.includes(dateStr)) {
    return { closed: true, reason: `Xưởng tạm nghỉ vào ngày ${dateStr}.` };
  }

  const day = date.getDay();
  const weekdayAllowed =
    config.allowedWeekdays.includes(day) || (isStaff && config.allowStaffOnClosedDays);

  if (!weekdayAllowed) {
    if (day === 0) {
      return {
        closed: true,
        reason: isStaff
          ? 'Xưởng nghỉ Chủ nhật, không nhận đặt lịch vào ngày này.'
          : 'Xưởng nghỉ Chủ nhật, vui lòng chọn ngày làm việc khác.',
      };
    }
    return {
      closed: true,
      reason: isStaff
        ? 'Ngày đã chọn không nằm trong lịch làm việc của xưởng.'
        : 'Xưởng không nhận lịch hẹn vào ngày đã chọn.',
    };
  }

  if (config.maxAdvanceDays > 0) {
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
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

export function findNextOpenBookingDate(
  fromDate: Date,
  config: BookingScheduleConfig,
  isStaff = false,
  now: Date = new Date()
): Date {
  const candidate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (candidate < todayStart) {
    candidate.setTime(todayStart.getTime());
  }
  for (let i = 0; i < 60; i++) {
    if (!isDateClosedForBooking(candidate, config, isStaff, now).closed) {
      return candidate;
    }
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate;
}

export function hasVehicleAppointmentOnDate(
  appointments: readonly VehicleAppointmentLike[],
  vehicleId: number | string | null | undefined,
  dateStr: string
): boolean {
  if (!vehicleId) return false;
  const targetVid = Number(vehicleId);
  if (!Number.isFinite(targetVid)) return false;

  return appointments.some((apt) => {
    if (!ACTIVE_VEHICLE_BOOKING_STATUSES.has(apt.status)) return false;
    const aptVid = Number(apt.vehicle_id || apt.vehicle?.id);
    if (aptVid !== targetVid) return false;
    const aptDateStr =
      typeof apt.scheduled_date === 'string'
        ? apt.scheduled_date.substring(0, 10)
        : new Date(apt.scheduled_date).toISOString().substring(0, 10);
    return aptDateStr === dateStr;
  });
}

export function findFirstValidSlotForDate(
  date: Date,
  config: BookingScheduleConfig,
  slotCounts?: Record<string, number>,
  activeSlotDateStr?: string,
  now: Date = new Date()
): string | null {
  const slots = config.timeSlots.length > 0 ? config.timeSlots : DEFAULT_BOOKING_CONFIG.timeSlots;
  const dateStr = formatLocalDateKey(date);
  for (const slot of slots) {
    const [hh, mm] = slot.split(':').map(Number);
    const slotDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      hh || 0,
      mm || 0,
      0,
      0
    );
    if (slotDate.getTime() < now.getTime() + config.minLeadMinutes * 60_000) continue;
    if (
      config.maxBookingsPerSlot > 0 &&
      slotCounts &&
      dateStr === activeSlotDateStr &&
      (slotCounts[slot] || 0) >= config.maxBookingsPerSlot
    ) {
      continue;
    }
    return slot;
  }
  return null;
}

export function findNearestAvailableDateForVehicle(params: {
  fromDate: Date;
  vehicleId: number | string | null | undefined;
  config: BookingScheduleConfig;
  appointments: readonly VehicleAppointmentLike[];
  isStaff?: boolean;
  now?: Date;
  maxSearchDays?: number;
}): Date | null {
  const {
    fromDate,
    vehicleId,
    config,
    appointments,
    isStaff = false,
    now = new Date(),
    maxSearchDays,
  } = params;

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const candidate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  if (candidate < todayStart) {
    candidate.setTime(todayStart.getTime());
  }

  const limit =
    maxSearchDays ??
    (config.maxAdvanceDays > 0 ? Math.min(config.maxAdvanceDays + 1, 180) : 90);

  for (let i = 0; i < limit; i++) {
    const closedCheck = isDateClosedForBooking(candidate, config, isStaff, now);
    if (!closedCheck.closed) {
      const hasSlot = findFirstValidSlotForDate(candidate, config, undefined, undefined, now) !== null;
      if (hasSlot) {
        const dateStr = formatLocalDateKey(candidate);
        if (!vehicleId || !hasVehicleAppointmentOnDate(appointments, vehicleId, dateStr)) {
          return candidate;
        }
      }
    }
    candidate.setDate(candidate.getDate() + 1);
  }
  return null;
}

export interface PortalAuthHandlers {
  onCredentialsRefreshed: (payload: {
    user: any;
    token: string;
    refreshToken?: string;
  }) => void;
  onForceLogout: () => void;
}

export interface CreateApiClientOptions {
  portal: 'customer' | 'internal';
  baseUrl?: string;
  noRefreshPaths: string[];
}

export interface ApiRequestConfig {
  url?: string;
  method?: string;
  data?: any;
  params?: Record<string, any>;
  headers?: Record<string, string>;
  responseType?: 'json' | 'blob' | 'text' | 'arraybuffer';
  signal?: AbortSignal;
  withCredentials?: boolean;
  _retry?: boolean;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  config: ApiRequestConfig;
}

export interface ApiClientError extends Error {
  config?: ApiRequestConfig;
  code?: string;
  response?: {
    status: number;
    statusText: string;
    data: any;
    headers: Record<string, string>;
  };
}

export interface ApiClient {
  <T = any>(config: ApiRequestConfig): Promise<ApiResponse<T>>;
  defaults: { baseURL: string };
  get: <T = any>(url: string, config?: ApiRequestConfig) => Promise<ApiResponse<T>>;
  delete: <T = any>(url: string, config?: ApiRequestConfig) => Promise<ApiResponse<T>>;
  post: <T = any>(url: string, data?: any, config?: ApiRequestConfig) => Promise<ApiResponse<T>>;
  put: <T = any>(url: string, data?: any, config?: ApiRequestConfig) => Promise<ApiResponse<T>>;
  patch: <T = any>(url: string, data?: any, config?: ApiRequestConfig) => Promise<ApiResponse<T>>;
}

function buildUrl(baseUrl: string, url = '', params?: Record<string, any>): string {
  const full = /^https?:\/\//i.test(url)
    ? url
    : `${baseUrl.replace(/\/+$/, '')}${url.startsWith('/') ? url : `/${url}`}`;

  if (!params) return full;
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) {
      v.forEach((item) => search.append(k, String(item)));
    } else {
      search.append(k, String(v));
    }
  }
  const qs = search.toString();
  if (!qs) return full;
  return `${full}${full.includes('?') ? '&' : '?'}${qs}`;
}

function headersToRecord(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

export function createApiClient(options: CreateApiClientOptions): {
  api: ApiClient;
  registerAuthHandlers: (handlers: PortalAuthHandlers) => void;
} {
  const baseUrl = options.baseUrl || 'http://localhost:5000';

  let authHandlers: PortalAuthHandlers | null = null;
  let isRefreshing = false;
  let failedQueue: Array<{
    resolve: (token: string | null) => void;
    reject: (err: unknown) => void;
  }> = [];

  const registerAuthHandlers = (handlers: PortalAuthHandlers) => {
    authHandlers = handlers;
  };

  function processQueue(error: unknown, token: string | null = null) {
    for (const prom of failedQueue) {
      if (error) prom.reject(error);
      else prom.resolve(token);
    }
    failedQueue = [];
  }

  function forceClientLogout() {
    if (authHandlers) {
      authHandlers.onForceLogout();
    } else if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        try {
          const ch = new BroadcastChannel('csc_session_channel');
          ch.postMessage({ type: 'USER_LOGGED_OUT' });
          ch.close();
        } catch {}
      }
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
  }

  async function executeRequest<T = any>(config: ApiRequestConfig): Promise<ApiResponse<T>> {
    const method = (config.method || 'GET').toUpperCase();
    const targetUrl = buildUrl(baseUrl, config.url, config.params);
    const headers: Record<string, string> = {
      'x-portal': options.portal,
      ...config.headers,
    };

    const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;
    let body: BodyInit | undefined;

    if (config.data !== undefined && method !== 'GET' && method !== 'HEAD') {
      if (isFormData || typeof config.data === 'string' || config.data instanceof Blob) {
        body = config.data;
        if (isFormData) {
          delete headers['Content-Type'];
          delete headers['content-type'];
        }
      } else {
        if (!headers['Content-Type'] && !headers['content-type']) {
          headers['Content-Type'] = 'application/json';
        }
        body = JSON.stringify(config.data);
      }
    } else if (!headers['Content-Type'] && !headers['content-type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(targetUrl, {
      method,
      headers,
      body,
      credentials: config.withCredentials === false ? 'same-origin' : 'include',
      signal: config.signal,
    });

    let parsedData: any = null;
    if (config.responseType === 'blob') {
      parsedData = await res.blob();
    } else if (config.responseType === 'arraybuffer') {
      parsedData = await res.arrayBuffer();
    } else if (config.responseType === 'text') {
      parsedData = await res.text();
    } else {
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      if (rawText) {
        if (contentType.includes('application/json')) {
          try {
            parsedData = JSON.parse(rawText);
          } catch {
            parsedData = rawText;
          }
        } else {
          try {
            parsedData = JSON.parse(rawText);
          } catch {
            parsedData = rawText;
          }
        }
      }
    }

    const responseObj: ApiResponse<T> = {
      data: parsedData,
      status: res.status,
      statusText: res.statusText,
      headers: headersToRecord(res.headers),
      config,
    };

    if (!res.ok) {
      const error: ApiClientError = new Error(
        (parsedData && typeof parsedData === 'object' && parsedData.message) ||
          `Request failed with status code ${res.status}`
      );
      error.config = config;
      error.response = {
        status: res.status,
        statusText: res.statusText,
        data: parsedData,
        headers: responseObj.headers,
      };
      throw error;
    }

    return responseObj;
  }

  async function request<T = any>(config: ApiRequestConfig): Promise<ApiResponse<T>> {
    try {
      return await executeRequest<T>(config);
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        throw err;
      }

      const reqUrl = config.url || '';
      if (options.noRefreshPaths.some((p) => reqUrl.includes(p)) || config._retry) {
        if (reqUrl.includes('/api/auth/refresh')) {
          forceClientLogout();
        }
        throw err;
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (newToken) => {
              const nextHeaders = { ...(config.headers || {}) };
              if (newToken) {
                nextHeaders.Authorization = `Bearer ${newToken}`;
              }
              resolve(request<T>({ ...config, headers: nextHeaders }));
            },
            reject,
          });
        });
      }

      const retryConfig: ApiRequestConfig = { ...config, _retry: true };
      isRefreshing = true;

      try {
        const refreshRes = await executeRequest<{ data?: { token?: string; refreshToken?: string; user?: any } }>({
          url: '/api/auth/refresh',
          method: 'POST',
          data: {},
        });

        const { token, refreshToken, user } = refreshRes.data?.data || {};
        if (!token || !user) {
          throw new Error('Invalid refresh response');
        }

        authHandlers?.onCredentialsRefreshed({ user, token, refreshToken });
        processQueue(null, token);

        const nextHeaders = { ...(retryConfig.headers || {}), Authorization: `Bearer ${token}` };
        return await executeRequest<T>({ ...retryConfig, headers: nextHeaders });
      } catch (refreshError) {
        processQueue(refreshError, null);
        forceClientLogout();
        throw refreshError;
      } finally {
        isRefreshing = false;
      }
    }
  }

  const api = ((config: ApiRequestConfig) => request(config)) as ApiClient;
  api.defaults = { baseURL: baseUrl };
  api.get = (url, config = {}) => request({ ...config, url, method: 'GET' });
  api.delete = (url, config = {}) => request({ ...config, url, method: 'DELETE' });
  api.post = (url, data, config = {}) => request({ ...config, url, data, method: 'POST' });
  api.put = (url, data, config = {}) => request({ ...config, url, data, method: 'PUT' });
  api.patch = (url, data, config = {}) => request({ ...config, url, data, method: 'PATCH' });

  return { api, registerAuthHandlers };
}

export function getStoredAuthUser<T>(): T | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem('user');
  if (!data) return null;
  try {
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

export function persistAuthSessionUser(user: unknown, sessionCookieName: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  document.cookie = `${sessionCookieName}=1; path=/; SameSite=Lax`;
}

export function clearAuthSessionStorage(sessionCookieName: string): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  document.cookie = `${sessionCookieName}=; path=/; Max-Age=0; SameSite=Lax`;
}

export interface SharedAppearanceStyleConfig {
  colors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    text?: string;
    border?: string;
  };
  typography?: {
    primaryFont?: string;
    secondaryFont?: string;
    baseFontSizePx?: number;
  };
}

export async function fetchInitialSystemStatus<T>(): Promise<T | null> {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  try {
    const res = await fetch(`${baseUrl}/api/public/system-status`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: T };
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export function buildSsrThemeStyle(app?: SharedAppearanceStyleConfig | null): Record<string, string | undefined> | undefined {
  if (!app) return undefined;
  const primary = app.colors?.primary;
  return {
    '--theme-primary': primary,
    '--theme-primary-hover': primary ? `color-mix(in srgb, ${primary} 86%, #000000)` : undefined,
    '--theme-primary-active': primary ? `color-mix(in srgb, ${primary} 74%, #000000)` : undefined,
    '--theme-secondary': app.colors?.secondary,
    '--theme-accent': app.colors?.accent,
    '--theme-bg': app.colors?.background,
    '--theme-text': app.colors?.text,
    '--theme-border': app.colors?.border,
    '--theme-font-sans': app.typography?.primaryFont
      ? `"${app.typography.primaryFont}", "Be Vietnam Pro", sans-serif`
      : undefined,
    '--theme-font-mono':
      app.typography?.secondaryFont === 'None'
        ? `"${app.typography?.primaryFont || 'Be Vietnam Pro'}", sans-serif`
        : app.typography?.secondaryFont
          ? `"${app.typography.secondaryFont}", "JetBrains Mono", monospace`
          : undefined,
    '--theme-base-size': app.typography?.baseFontSizePx ? `${app.typography.baseFontSizePx}px` : undefined,
  };
}

export function applyAppearanceThemeToDocument(
  app: SharedAppearanceStyleConfig & { faviconUrl?: string | null },
  extraColorVars?: (colors: NonNullable<SharedAppearanceStyleConfig['colors']>, root: HTMLElement) => void
): void {
  const root = document.documentElement;
  const colors = app.colors || {};
  if (colors.primary) {
    root.style.setProperty('--theme-primary', colors.primary);
    root.style.setProperty('--theme-primary-hover', `color-mix(in srgb, ${colors.primary} 86%, #000000)`);
    root.style.setProperty('--theme-primary-active', `color-mix(in srgb, ${colors.primary} 74%, #000000)`);
    root.style.setProperty('--color-primary', colors.primary);
  }
  if (colors.accent) root.style.setProperty('--theme-accent', colors.accent);
  if (colors.secondary) {
    root.style.setProperty('--theme-secondary', colors.secondary);
    root.style.setProperty('--color-secondary', colors.secondary);
  }
  if (colors.background) {
    root.style.setProperty('--theme-bg', colors.background);
    root.style.setProperty('--color-background', colors.background);
  }
  if (colors.text) root.style.setProperty('--theme-text', colors.text);
  if (colors.border) {
    root.style.setProperty('--theme-border', colors.border);
    root.style.setProperty('--color-outline-variant', colors.border);
  }
  extraColorVars?.(colors, root);

  const primaryFont = app.typography?.primaryFont || 'Be Vietnam Pro';
  const secondaryFont = app.typography?.secondaryFont || 'JetBrains Mono';
  const baseSize = app.typography?.baseFontSizePx || 15;

  root.style.setProperty('--theme-font-sans', `"${primaryFont}", "Be Vietnam Pro", sans-serif`);
  root.style.setProperty(
    '--theme-font-mono',
    secondaryFont === 'None'
      ? `"${primaryFont}", "Be Vietnam Pro", sans-serif`
      : `"${secondaryFont}", "JetBrains Mono", monospace`
  );
  root.style.setProperty('--theme-base-size', `${baseSize}px`);

  const googleFontFamilies: string[] = [];
  if (primaryFont !== 'Be Vietnam Pro') {
    googleFontFamilies.push(`family=${encodeURIComponent(primaryFont)}:wght@400;500;600;700`);
  }
  if (secondaryFont !== 'JetBrains Mono' && secondaryFont !== 'None') {
    googleFontFamilies.push(`family=${encodeURIComponent(secondaryFont)}:wght@500;600;700`);
  }
  if (googleFontFamilies.length > 0) {
    let fontLink = document.getElementById('autocare-dynamic-fonts') as HTMLLinkElement | null;
    if (!fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = 'autocare-dynamic-fonts';
      fontLink.rel = 'stylesheet';
      document.head.appendChild(fontLink);
    }
    fontLink.href = `https://fonts.googleapis.com/css2?${googleFontFamilies.join('&')}&display=swap`;
  }

  if (app.faviconUrl) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = app.faviconUrl;
  }
}

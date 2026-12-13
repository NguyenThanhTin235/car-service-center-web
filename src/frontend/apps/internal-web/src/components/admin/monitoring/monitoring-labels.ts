export function formatOverallStatus(status: string): string {
  if (status === 'HEALTHY') return 'Ổn định';
  if (status === 'WARNING') return 'Cảnh báo';
  if (status === 'CRITICAL') return 'Nghiêm trọng';
  return status;
}

export function formatBusinessSeverity(severity: string): string {
  if (severity === 'OK') return 'Ổn định';
  if (severity === 'WARNING') return 'Cảnh báo';
  if (severity === 'CRITICAL') return 'Nghiêm trọng';
  return severity;
}

export function formatBudgetAlertState(state: string): string {
  if (state === 'OK') return 'Trong ngân sách';
  if (state === 'WARNING_ACTUAL_OVER_80' || state === 'WARNING_ACTUAL') {
    return 'Cảnh báo vượt 80% ngân sách';
  }
  if (state === 'WARNING_FORECAST_OVER_100' || state === 'WARNING_FORECAST') {
    return 'Dự báo vượt ngân sách';
  }
  if (state === 'EXCEEDED') return 'Vượt ngân sách';
  return 'Chưa kết nối';
}

export function formatAlarmState(state: string): string {
  if (state === 'OK') return 'Bình thường';
  if (state === 'ALARM') return 'Đang cảnh báo';
  if (state === 'INSUFFICIENT_DATA') return 'Thiếu dữ liệu';
  return state;
}

export function formatAvailabilityStatus(status: string): string {
  if (status === 'UP') return 'Hoạt động';
  if (status === 'DEGRADED') return 'Suy giảm';
  if (status === 'DOWN') return 'Ngừng hoạt động';
  return status;
}

export function formatComponentName(comp: string): string {
  const map: Record<string, string> = {
    backendApi: 'Hệ thống API',
    database: 'Cơ sở dữ liệu',
    redis: 'Bộ nhớ đệm Redis',
    socketio: 'Kết nối thời gian thực',
    ai: 'Dịch vụ AI',
    aiService: 'Dịch vụ AI',
    sepay: 'Cổng thanh toán SePay',
    email: 'Dịch vụ Email',
    storage: 'Lưu trữ tệp',
  };
  return map[comp] || comp;
}

export function formatLogLevel(level: string): string {
  if (level === 'ERROR') return 'Lỗi';
  if (level === 'WARN') return 'Cảnh báo';
  if (level === 'INFO') return 'Thông tin';
  return 'Khác';
}

export function formatRedisStatus(status: string): string {
  if (status === 'up') return 'Đã kết nối';
  if (status === 'degraded' || status === 'fallback') return 'Dự phòng';
  return 'Mất kết nối';
}

export function formatRedisMode(mode: string): string {
  if (mode === 'redis') return 'Máy chủ Redis';
  if (mode === 'memory-fallback') return 'Bộ nhớ cục bộ (dự phòng)';
  return mode;
}

export function formatStorageProvider(provider: string): string {
  if (provider === 's3') return 'AWS S3';
  if (provider === 'local') return 'Lưu trữ cục bộ';
  return provider;
}

export function formatUptimeVi(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d} ngày ${h} giờ ${m} phút`;
  if (h > 0) return `${h} giờ ${m} phút`;
  return `${m} phút ${seconds % 60} giây`;
}

export const MONITORING_TILE_THEMES = {
  navy: {
    container: 'bg-[#0c2340] text-white shadow-md',
    label: 'text-zinc-300',
    subtitle: 'text-zinc-300/90',
    divider: 'border-white/10',
  },
  cobalt: {
    container: 'bg-[#0050cd] text-white shadow-md shadow-[#0050cd]/20',
    label: 'text-blue-100',
    subtitle: 'text-blue-100/90',
    divider: 'border-white/15',
  },
  slate: {
    container: 'bg-[#e4e7ec] text-zinc-900 shadow-xs border border-slate-300/80',
    label: 'text-slate-700',
    subtitle: 'text-slate-600',
    divider: 'border-black/10',
  },
  obsidian: {
    container: 'bg-[#111827] text-white shadow-md',
    label: 'text-slate-300',
    subtitle: 'text-slate-300/90',
    divider: 'border-white/10',
  },
  indigo: {
    container: 'bg-[#4338ca] text-white shadow-md',
    label: 'text-indigo-100',
    subtitle: 'text-indigo-100/90',
    divider: 'border-white/15',
  },
} as const;

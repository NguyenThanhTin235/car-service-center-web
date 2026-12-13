export { formatVND, formatNumber } from '@car-service-center/lib';

/**
 * Tính số phút chờ từ thời điểm tiếp nhận
 */
export function getWaitMinutes(arrivedAt?: string | null): number {
  if (!arrivedAt) return 0;
  const ts = new Date(arrivedAt).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 60000));
}

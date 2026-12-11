import api from '@/lib/axios';
import {
  BookingScheduleConfig,
  DEFAULT_BOOKING_CONFIG,
  PublicBookingConfigResponse,
  isDateClosedForBooking,
  findNextOpenBookingDate,
} from '@car-service-center/lib';

export type { BookingScheduleConfig, PublicBookingConfigResponse };
export { DEFAULT_BOOKING_CONFIG, isDateClosedForBooking, findNextOpenBookingDate };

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

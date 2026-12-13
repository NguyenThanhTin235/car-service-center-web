import api from '@/lib/axios';
import {
  BookingScheduleConfig,
  DEFAULT_BOOKING_CONFIG,
  PublicBookingConfigResponse,
  VehicleAppointmentLike,
  isDateClosedForBooking,
  findNextOpenBookingDate,
  findFirstValidSlotForDate,
  findNearestAvailableDateForVehicle,
  hasVehicleAppointmentOnDate,
  formatLocalDateKey,
  formatDisplayDateVi,
} from '@car-service-center/lib';

export type { BookingScheduleConfig, PublicBookingConfigResponse, VehicleAppointmentLike };
export {
  DEFAULT_BOOKING_CONFIG,
  isDateClosedForBooking,
  findNextOpenBookingDate,
  findFirstValidSlotForDate,
  findNearestAvailableDateForVehicle,
  hasVehicleAppointmentOnDate,
  formatLocalDateKey,
  formatDisplayDateVi,
};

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

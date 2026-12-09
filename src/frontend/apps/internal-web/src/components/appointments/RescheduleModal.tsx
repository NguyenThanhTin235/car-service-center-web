import React, { useEffect, useState } from 'react';
import { useAppDispatch } from '@/store';
import { rescheduleAppointment, Appointment } from '@/store/slices/appointmentSlice';
import toast from 'react-hot-toast';
import {
  BookingScheduleConfig,
  DEFAULT_BOOKING_CONFIG,
  fetchPublicBookingConfig,
  isDateClosedForBooking,
} from '@/lib/api/booking-config.api';

interface RescheduleModalProps {
  appointment: Appointment;
  onClose: () => void;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function RescheduleModal({ appointment, onClose }: RescheduleModalProps) {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingConfig, setBookingConfig] = useState<BookingScheduleConfig>(DEFAULT_BOOKING_CONFIG);

  const [date, setDate] = useState<string>(
    typeof appointment.scheduled_date === 'string'
      ? appointment.scheduled_date.substring(0, 10)
      : new Date(appointment.scheduled_date).toISOString().split('T')[0]
  );
  const [time, setTime] = useState<string>(appointment.scheduled_time_str);
  const [notes, setNotes] = useState<string>(appointment.notes || '');

  useEffect(() => {
    fetchPublicBookingConfig(date)
      .then((res) => setBookingConfig(res.config))
      .catch(() => {});
  }, [date]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) {
      setError('Vui lòng chọn ngày và giờ hẹn mới');
      return;
    }

    const mins = toMinutes(time);
    if (mins < toMinutes(bookingConfig.openTime) || mins > toMinutes(bookingConfig.closeTime)) {
      setError(`Chỉ có thể dời lịch trong giờ hoạt động (${bookingConfig.openTime} - ${bookingConfig.closeTime})`);
      return;
    }

    if (
      bookingConfig.enforceSlotWhitelist &&
      bookingConfig.timeSlots.length > 0 &&
      !bookingConfig.timeSlots.includes(time)
    ) {
      setError('Vui lòng chọn một trong các khung giờ tiếp nhận hợp lệ của xưởng.');
      return;
    }

    const selectedDateTime = new Date(`${date}T${time}`);
    const closedCheck = isDateClosedForBooking(new Date(`${date}T00:00:00`), bookingConfig, true);
    if (closedCheck.closed) {
      setError(closedCheck.reason || 'Ngày đã chọn không nhận lịch hẹn.');
      return;
    }
    if (selectedDateTime < new Date()) {
      setError('Không thể dời lịch sang thời gian trong quá khứ');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await dispatch(
        rescheduleAppointment({
          id: appointment.id,
          updateData: {
            scheduled_date: date,
            scheduled_time: time,
            notes,
          },
        })
      ).unwrap();
      toast.success(`Dời lịch hẹn #${appointment.id} thành công!`);
      onClose();
    } catch (err: unknown) {
      const e = err as { message?: string };
      const errMsg = typeof err === 'string' ? err : e?.message || 'Đã có lỗi xảy ra khi dời lịch';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-on-surface/40 z-50 backdrop-blur-sm sa-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Dời lịch hẹn #${appointment.id}`}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="bg-surface-container-lowest w-full max-w-md max-h-[90dvh] rounded-xl shadow-2xl overflow-hidden flex flex-col sa-modal-panel">
          <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-bright shrink-0">
            <h2 className="text-title-md font-title-md font-bold text-on-surface">
              Dời lịch hẹn #{appointment.id}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] flex items-center justify-center text-secondary hover:text-on-surface rounded-full hover:bg-surface-container transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl" data-icon="close" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-5 flex flex-col gap-4 overflow-y-auto flex-1">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-error-container text-on-error-container text-body-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-base" data-icon="error" aria-hidden="true">
                  error
                </span>
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-label-md font-label-md font-semibold text-on-surface">
                  Ngày mới <span className="text-error">*</span>
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setError(null);
                  }}
                  className="h-10 px-3 bg-surface border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-label-md font-semibold text-on-surface">
                  Giờ hẹn mới <span className="text-error">*</span>
                </label>
                {bookingConfig.enforceSlotWhitelist && bookingConfig.timeSlots.length > 0 ? (
                  <select
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      setError(null);
                    }}
                    className="h-10 px-3 bg-surface border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                  >
                    {bookingConfig.timeSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      setError(null);
                    }}
                    className="h-10 px-3 bg-surface border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow"
                  />
                )}
              </div>
            </div>

            {bookingConfig.timeSlots.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-500">Chọn nhanh khung giờ tiếp nhận:</span>
                <div className="flex flex-wrap gap-1.5">
                  {bookingConfig.timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setTime(slot);
                        setError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                        time === slot
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-label-md font-semibold text-on-surface">Ghi chú thêm</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Lý do dời lịch..."
                className="p-3 h-20 bg-surface border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow resize-none"
              />
            </div>
          </form>

          <div className="px-5 py-3 border-t border-outline-variant bg-surface-bright flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-label-md font-label-md font-semibold text-secondary hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-2 bg-primary hover:bg-primary/90 text-on-primary text-label-md font-label-md font-bold rounded-lg shadow-sm active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 cursor-pointer"
            >
              Cập nhật
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  BookingScheduleConfig,
  DEFAULT_BOOKING_CONFIG,
  fetchAdminBookingConfig,
  updateAdminBookingConfig,
} from '@/lib/api/booking-config.api';
import UnsavedChangesBar from '@/components/admin/system-config/UnsavedChangesBar';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';

const WEEKDAYS_UI = [
  { day: 1, label: 'Thứ 2', short: 'T2' },
  { day: 2, label: 'Thứ 3', short: 'T3' },
  { day: 3, label: 'Thứ 4', short: 'T4' },
  { day: 4, label: 'Thứ 5', short: 'T5' },
  { day: 5, label: 'Thứ 6', short: 'T6' },
  { day: 6, label: 'Thứ 7', short: 'T7' },
  { day: 0, label: 'Chủ nhật', short: 'CN' },
];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function AdminBookingSettingsPage() {
  const [config, setConfig] = useState<BookingScheduleConfig>(DEFAULT_BOOKING_CONFIG);
  const [savedConfig, setSavedConfig] = useState<BookingScheduleConfig>(DEFAULT_BOOKING_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [newSlot, setNewSlot] = useState('11:00');
  const [newClosedDate, setNewClosedDate] = useState('');
  const [newBreakStart, setNewBreakStart] = useState('12:00');
  const [newBreakEnd, setNewBreakEnd] = useState('13:30');

  const { isDirty, pendingHref, confirmLeave, cancelLeave } = useUnsavedChangesGuard(
    config,
    savedConfig
  );

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminBookingConfig();
      const normalized = { ...data, breakIntervals: data.breakIntervals || [] };
      setConfig(normalized);
      setSavedConfig(normalized);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setError(
        e?.response?.data?.message || e?.message || 'Không thể tải cấu hình lịch hẹn.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadConfig());
  }, [loadConfig]);

  const breakIntervals = useMemo(() => config.breakIntervals || [], [config.breakIntervals]);

  const morningSlots = useMemo(
    () => config.timeSlots.filter((s) => toMinutes(s) < 12 * 60),
    [config.timeSlots]
  );
  const afternoonSlots = useMemo(
    () => config.timeSlots.filter((s) => toMinutes(s) >= 12 * 60),
    [config.timeSlots]
  );

  const handleToggleWeekday = (day: number) => {
    setConfig((prev) => {
      const exists = prev.allowedWeekdays.includes(day);
      if (exists && prev.allowedWeekdays.length <= 1) {
        toast.error('Phải giữ lại ít nhất 1 ngày làm việc trong tuần.');
        return prev;
      }
      const next = exists
        ? prev.allowedWeekdays.filter((d) => d !== day)
        : [...prev.allowedWeekdays, day].sort((a, b) => a - b);
      return { ...prev, allowedWeekdays: next };
    });
  };

  const handleAddSlot = () => {
    const trimmed = newSlot.trim();
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmed)) {
      toast.error('Khung giờ phải đúng định dạng HH:mm.');
      return;
    }
    const mins = toMinutes(trimmed);
    if (mins < toMinutes(config.openTime) || mins > toMinutes(config.closeTime)) {
      toast.error(
        `Khung giờ ${trimmed} phải nằm trong giờ mở cửa (${config.openTime} – ${config.closeTime}).`
      );
      return;
    }
    const hitBreak = breakIntervals.find(
      (b) => mins >= toMinutes(b.start) && mins < toMinutes(b.end)
    );
    if (hitBreak) {
      toast.error(
        `Khung giờ ${trimmed} nằm trong thời gian nghỉ giữa ca (${hitBreak.start} – ${hitBreak.end}).`
      );
      return;
    }
    if (config.timeSlots.includes(trimmed)) {
      toast.error(`Khung giờ ${trimmed} đã tồn tại trong danh sách.`);
      return;
    }
    setConfig((prev) => ({
      ...prev,
      timeSlots: [...prev.timeSlots, trimmed].sort((a, b) => toMinutes(a) - toMinutes(b)),
    }));
    toast.success(`Đã thêm khung giờ ${trimmed}`);
  };

  const handleRemoveSlot = (slot: string) => {
    if (config.timeSlots.length <= 1) {
      toast.error('Phải giữ lại ít nhất 1 khung giờ tiếp nhận.');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.filter((s) => s !== slot),
    }));
  };

  const handleAddClosedDate = () => {
    const d = newClosedDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      toast.error('Vui lòng chọn ngày nghỉ hợp lệ.');
      return;
    }
    if (config.closedDates.includes(d)) {
      toast.error('Ngày nghỉ này đã có trong danh sách.');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      closedDates: [...prev.closedDates, d].sort(),
    }));
    setNewClosedDate('');
  };

  const handleRemoveClosedDate = (dateStr: string) => {
    setConfig((prev) => ({
      ...prev,
      closedDates: prev.closedDates.filter((d) => d !== dateStr),
    }));
  };

  const handleAddBreakInterval = () => {
    const start = newBreakStart.trim();
    const end = newBreakEnd.trim();
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(start) || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(end)) {
      toast.error('Thời gian nghỉ giữa ca phải đúng định dạng HH:mm.');
      return;
    }
    if (toMinutes(start) >= toMinutes(end)) {
      toast.error(`Giờ bắt đầu nghỉ (${start}) phải nhỏ hơn giờ kết thúc (${end}).`);
      return;
    }
    if (toMinutes(start) < toMinutes(config.openTime) || toMinutes(end) > toMinutes(config.closeTime)) {
      toast.error(
        `Thời gian nghỉ giữa ca (${start} – ${end}) phải nằm trong giờ hoạt động (${config.openTime} – ${config.closeTime}).`
      );
      return;
    }
    const conflictSlot = config.timeSlots.find(
      (s) => toMinutes(s) >= toMinutes(start) && toMinutes(s) < toMinutes(end)
    );
    if (conflictSlot) {
      toast.error(`Khung giờ ${conflictSlot} đang nằm trong khoảng nghỉ (${start} – ${end}). Hãy xóa khung giờ này trước.`);
      return;
    }
    setConfig((prev) => ({
      ...prev,
      breakIntervals: [...(prev.breakIntervals || []), { start, end }].sort(
        (a, b) => toMinutes(a.start) - toMinutes(b.start)
      ),
    }));
  };

  const handleRemoveBreakInterval = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      breakIntervals: (prev.breakIntervals || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (toMinutes(config.openTime) >= toMinutes(config.closeTime)) {
      toast.error('Giờ mở cửa phải nhỏ hơn giờ đóng cửa.');
      return;
    }
    if (config.maxBookingsPerSlot < 0 || config.maxBookingsPerSlot > 100) {
      toast.error('Giới hạn số xe mỗi khung giờ phải từ 0 đến 100.');
      return;
    }
    if (config.minLeadMinutes < 0 || config.minLeadMinutes > 10080) {
      toast.error('Thời gian đặt trước tối thiểu phải từ 0 đến 10.080 phút.');
      return;
    }
    if (config.maxAdvanceDays < 0 || config.maxAdvanceDays > 365) {
      toast.error('Số ngày cho phép đặt trước tối đa phải từ 0 đến 365 ngày.');
      return;
    }
    const invalidSlot = config.timeSlots.find(
      (s) => toMinutes(s) < toMinutes(config.openTime) || toMinutes(s) > toMinutes(config.closeTime)
    );
    if (invalidSlot) {
      toast.error(
        `Khung giờ ${invalidSlot} đang nằm ngoài giờ hoạt động (${config.openTime} – ${config.closeTime}).`
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAdminBookingConfig(config);
      const normalized = { ...updated, breakIntervals: updated.breakIntervals || [] };
      setConfig(normalized);
      setSavedConfig(normalized);
      toast.success('Đã lưu cấu hình vận hành lịch hẹn thành công!');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(
        e?.response?.data?.message || e?.message || 'Lỗi khi lưu cấu hình lịch hẹn.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-80 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 bg-slate-100 rounded-2xl border border-slate-200" />
          <div className="lg:col-span-5 h-96 bg-slate-100 rounded-2xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-6 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 text-sm font-semibold text-rose-800">
          <span className="material-symbols-outlined text-rose-600">error</span>
          <span>{error}</span>
        </div>
        <button
          type="button"
          onClick={loadConfig}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col min-w-0 w-full space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Khung giờ nhận lịch (Col 7) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0050cd] flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">schedule</span>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Khung giờ nhận lịch
                </h2>
                <p className="text-xs text-slate-500">
                  Thiết lập giờ mở/đóng cửa và các mốc giờ nhận xe trong ngày
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold font-mono tabular-nums">
              {config.timeSlots.length} khung giờ
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Giờ bắt đầu nhận xe
              </label>
              <input
                type="time"
                value={config.openTime}
                onChange={(e) => setConfig((prev) => ({ ...prev, openTime: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Giờ kết thúc nhận xe
              </label>
              <input
                type="time"
                value={config.closeTime}
                onChange={(e) => setConfig((prev) => ({ ...prev, closeTime: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          {/* Thêm mốc giờ */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-end gap-2">
            <div className="flex-1 min-w-[110px]">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Thêm mốc giờ
              </label>
              <input
                type="time"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                className="w-full h-9 px-2.5 bg-white rounded-lg border border-slate-200 text-xs font-mono tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={handleAddSlot}
              className="h-9 px-3 rounded-lg bg-[#0050cd] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              + Thêm
            </button>
          </div>

          {/* Ca sáng */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Ca sáng ({morningSlots.length})
            </p>
            {morningSlots.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Chưa có khung giờ buổi sáng.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {morningSlots.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs font-bold font-mono tabular-nums"
                  >
                    {slot}
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(slot)}
                      aria-label={`Xóa khung giờ ${slot}`}
                      className="w-4 h-4 rounded-full hover:bg-blue-200 text-blue-700 flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Ca chiều */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Ca chiều ({afternoonSlots.length})
            </p>
            {afternoonSlots.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Chưa có khung giờ buổi chiều.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {afternoonSlots.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-indigo-900 text-xs font-bold font-mono tabular-nums"
                  >
                    {slot}
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(slot)}
                      aria-label={`Xóa khung giờ ${slot}`}
                      className="w-4 h-4 rounded-full hover:bg-indigo-200 text-indigo-700 flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Nghỉ giữa ca */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div>
              <p className="text-xs font-bold text-slate-700">Khoảng thời gian nghỉ giữa ca</p>
              <p className="text-[11px] text-slate-500">Không nhận lịch và không cho thêm khung giờ trong khoảng nghỉ này</p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[100px]">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Từ giờ</label>
                <input
                  type="time"
                  value={newBreakStart}
                  onChange={(e) => setNewBreakStart(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums"
                />
              </div>
              <div className="flex-1 min-w-[100px]">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Đến giờ</label>
                <input
                  type="time"
                  value={newBreakEnd}
                  onChange={(e) => setNewBreakEnd(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={handleAddBreakInterval}
                className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                + Thêm ca nghỉ
              </button>
            </div>
            {breakIntervals.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {breakIntervals.map((b, idx) => (
                  <span
                    key={`${b.start}-${b.end}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-semibold"
                  >
                    {b.start} – {b.end}
                    <button
                      type="button"
                      onClick={() => handleRemoveBreakInterval(idx)}
                      aria-label={`Xóa giờ nghỉ ${b.start} – ${b.end}`}
                      className="w-4 h-4 rounded-full hover:bg-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          </div>

          <div className="hidden lg:flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConfig(DEFAULT_BOOKING_CONFIG);
                toast.success('Đã nạp lại thông số mặc định (chưa lưu).');
              }}
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              Khôi phục mặc định
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {saving ? 'progress_activity' : 'save'}
              </span>
              <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình lịch hẹn'}</span>
            </button>
          </div>
        </div>

        {/* Right: Ngày làm việc & Ràng buộc (Col 5) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">event_available</span>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ngày làm việc &amp; Quyền Lễ tân
                </h2>
                <p className="text-xs text-slate-500">Bật/tắt các thứ nhận lịch hẹn trong tuần</p>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-2">
              {WEEKDAYS_UI.map((w) => {
                const active = config.allowedWeekdays.includes(w.day);
                return (
                  <button
                    key={w.day}
                    type="button"
                    onClick={() => handleToggleWeekday(w.day)}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0050cd] border-[#0050cd] text-white shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.allowStaffOnClosedDays}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, allowStaffOnClosedDays: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
              <div>
                <span className="block text-xs font-bold text-amber-950">
                  Cho phép Lễ tân đặt lịch ngoại lệ vào ngày nghỉ trong tuần
                </span>
                <span className="block text-[11px] text-amber-800 mt-0.5">
                  Mặc định tắt: Lễ tân bị khóa đặt/dời lịch vào Chủ nhật hoặc các thứ không bật ở trên.
                </span>
              </div>
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">tune</span>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Giới hạn &amp; Ràng buộc đặt lịch
                </h2>
                <p className="text-xs text-slate-500">
                  Kiểm soát sức chứa mỗi khung giờ và quy tắc thời gian đặt lịch
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="max-bookings-per-slot"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Số xe tối đa mỗi khung giờ (0 = không giới hạn)
              </label>
              <input
                id="max-bookings-per-slot"
                type="number"
                min={0}
                max={100}
                value={config.maxBookingsPerSlot}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                  setConfig((prev) => ({ ...prev, maxBookingsPerSlot: val }));
                }}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:border-blue-600 outline-none"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Khi đạt giới hạn, hệ thống tự động khóa khung giờ đó cho cả Khách hàng và Lễ tân (tối đa 100).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="min-lead-minutes"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Đặt trước tối thiểu (phút)
                </label>
                <input
                  id="min-lead-minutes"
                  type="number"
                  min={0}
                  max={10080}
                  value={config.minLeadMinutes}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(10080, Math.round(Number(e.target.value) || 0)));
                    setConfig((prev) => ({ ...prev, minLeadMinutes: val }));
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:border-blue-600 outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">0 = không giới hạn</p>
              </div>

              <div>
                <label
                  htmlFor="max-advance-days"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Đặt trước tối đa (ngày)
                </label>
                <input
                  id="max-advance-days"
                  type="number"
                  min={0}
                  max={365}
                  value={config.maxAdvanceDays}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(365, Math.round(Number(e.target.value) || 0)));
                    setConfig((prev) => ({ ...prev, maxAdvanceDays: val }));
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:border-blue-600 outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">0 = không giới hạn</p>
              </div>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enforceSlotWhitelist}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, enforceSlotWhitelist: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#0050cd] focus:ring-blue-600"
              />
              <div>
                <span className="block text-xs font-bold text-slate-900">
                  Bắt buộc chọn đúng khung giờ đã cấu hình
                </span>
                <span className="block text-[11px] text-slate-600 mt-0.5">
                  Chỉ cho phép đặt lịch vào các mốc giờ nằm trong danh sách Ca sáng / Ca chiều.
                </span>
              </div>
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Ngày nghỉ lễ / Đóng cửa xưởng</h3>
              <p className="text-xs text-slate-500">
                Khóa nhận lịch vào các ngày lễ hoặc bảo trì xưởng cụ thể
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={newClosedDate}
                onChange={(e) => setNewClosedDate(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono focus:border-blue-600 outline-none"
              />
              <button
                type="button"
                onClick={handleAddClosedDate}
                className="h-10 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                + Thêm ngày
              </button>
            </div>

            {config.closedDates.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Chưa cấu hình ngày nghỉ lễ riêng.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {config.closedDates.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-mono font-semibold"
                  >
                    {d}
                    <button
                      type="button"
                      onClick={() => handleRemoveClosedDate(d)}
                      className="w-4 h-4 rounded-full hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex lg:hidden flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => {
            setConfig(DEFAULT_BOOKING_CONFIG);
            toast.success('Đã nạp lại thông số mặc định (chưa lưu).');
          }}
          className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
        >
          Khôi phục mặc định
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {saving ? 'progress_activity' : 'save'}
          </span>
          <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình lịch hẹn'}</span>
        </button>
      </div>

      <UnsavedChangesBar
        isDirty={isDirty}
        saving={saving}
        saveLabel="Lưu cấu hình lịch hẹn"
        onDiscard={() => setConfig(savedConfig)}
        pendingHref={pendingHref}
        onConfirmLeave={confirmLeave}
        onCancelLeave={cancelLeave}
      />
    </form>
  );
}

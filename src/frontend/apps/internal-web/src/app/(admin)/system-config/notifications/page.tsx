'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import NotificationTemplateModal from '@/components/admin/system-config/NotificationTemplateModal';
import TablePagination from '@/components/shared/TablePagination';
import UnsavedChangesBar from '@/components/admin/system-config/UnsavedChangesBar';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import {
  DEFAULT_NOTIFICATION_CONFIG,
  NotificationConfig,
  NotificationEventConfig,
  NotificationSendTiming,
  fetchNotificationConfig,
  updateNotificationConfig,
} from '@/lib/api/system-config.api';

const TIMING_LABELS: Record<NotificationSendTiming, string> = {
  IMMEDIATE: 'Gửi tức thời',
  DELAY_5M: 'Trì hoãn 5 phút',
  BEFORE_24H: 'Nhắc trước 24 giờ',
  BUSINESS_HOURS_ONLY: 'Chỉ giờ hành chính',
};

export default function AdminNotificationsConfigPage() {
  const [config, setConfig] = useState<NotificationConfig | null>(null);
  const [savedConfig, setSavedConfig] = useState<NotificationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | 'CUSTOMER' | 'INTERNAL' | 'AUTH'>('ALL');
  const [editingEvent, setEditingEvent] = useState<NotificationEventConfig | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const { isDirty, pendingHref, confirmLeave, cancelLeave } = useUnsavedChangesGuard(
    config,
    savedConfig
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotificationConfig();
      setConfig(data);
      setSavedConfig(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Không thể tải cấu hình thông báo.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredEvents = useMemo(() => {
    if (!config) return [];
    const q = search.trim().toLowerCase();
    return config.events.filter((ev) => {
      const isAuth = ev.eventKey.startsWith('AUTH_');
      const matchAudience =
        audienceFilter === 'ALL' ||
        (audienceFilter === 'AUTH' ? isAuth : ev.audience === audienceFilter);
      const matchSearch =
        !q || ev.label.toLowerCase().includes(q) || ev.eventKey.toLowerCase().includes(q);
      return matchAudience && matchSearch;
    });
  }, [audienceFilter, config, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, audienceFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEvents.slice(start, start + pageSize);
  }, [filteredEvents, pageSize, safePage]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    try {
      const updated = await updateNotificationConfig(config);
      setConfig(updated);
      setSavedConfig(updated);
      toast.success('Đã lưu cấu hình thông báo tự động thành công!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Lỗi khi lưu cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-80 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-24 bg-slate-100 rounded-2xl border border-slate-200" />
          <div className="h-24 bg-slate-100 rounded-2xl border border-slate-200" />
        </div>
        <div className="h-96 bg-slate-100 rounded-2xl border border-slate-200" />
      </div>
    );
  }

  if (error || !config) {
    return (
      <div
        role="alert"
        className="p-6 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 text-sm font-semibold text-rose-800">
          <span className="material-symbols-outlined text-rose-600">error</span>
          <span>{error || 'Chưa có dữ liệu cấu hình thông báo.'}</span>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
        >
          Tải lại cấu hình
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col min-w-0 w-full space-y-6">
      {/* Master Channels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0050cd] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                notifications_active
              </span>
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">In-App Notification</h2>
              <p className="text-xs text-slate-500">
                Thông báo chuông tức thời trên cổng Khách hàng &amp; Nội bộ
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.channels.inAppEnabled}
              onChange={(e) =>
                setConfig((prev) =>
                  prev
                    ? { ...prev, channels: { ...prev.channels, inAppEnabled: e.target.checked } }
                    : prev
                )
              }
              className="w-5 h-5 rounded border-slate-300 text-[#0050cd]"
            />
            <span className="text-xs font-bold text-slate-700">
              {config.channels.inAppEnabled ? 'Đang bật' : 'Đã tắt'}
            </span>
          </label>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                mail
              </span>
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Email Notification</h2>
              <p className="text-xs text-slate-500">
                Gửi thư điện tử tự động qua SMTP / AWS SES
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.channels.emailEnabled}
              onChange={(e) =>
                setConfig((prev) =>
                  prev
                    ? { ...prev, channels: { ...prev.channels, emailEnabled: e.target.checked } }
                    : prev
                )
              }
              className="w-5 h-5 rounded border-slate-300 text-emerald-600"
            />
            <span className="text-xs font-bold text-slate-700">
              {config.channels.emailEnabled ? 'Đang bật' : 'Đã tắt'}
            </span>
          </label>
        </div>
      </div>

      {/* Events Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sự kiện..."
              className="h-9 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-600"
            />
            <select
              value={audienceFilter}
              onChange={(e) =>
                setAudienceFilter(e.target.value as 'ALL' | 'CUSTOMER' | 'INTERNAL' | 'AUTH')
              }
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none"
            >
              <option value="ALL">Tất cả đối tượng</option>
              <option value="CUSTOMER">Khách hàng</option>
              <option value="INTERNAL">Nội bộ Xưởng</option>
              <option value="AUTH">Xác thực &amp; Bảo mật (Auth)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfig(structuredClone(DEFAULT_NOTIFICATION_CONFIG));
                toast.success('Đã nạp lại cấu hình thông báo mặc định (chưa lưu).');
              }}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              Khôi phục mặc định
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {saving ? 'progress_activity' : 'save'}
              </span>
              <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình thông báo'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
              <tr>
                <th className="py-3 px-4">Sự kiện nghiệp vụ</th>
                <th className="py-3 px-3">Đối tượng</th>
                <th className="py-3 px-3 text-center">In-App</th>
                <th className="py-3 px-3 text-center">Email</th>
                <th className="py-3 px-3">Thời điểm gửi</th>
                <th className="py-3 px-4 text-center">Mẫu nội dung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedEvents.map((ev) => (
                <tr key={ev.eventKey} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{ev.label}</span>
                      {ev.customOverride && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          Đã tùy chỉnh mẫu
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                        ev.audience === 'INTERNAL'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-blue-50 text-[#0050cd] border border-blue-200'
                      }`}
                    >
                      {ev.audience === 'INTERNAL' ? 'Nội bộ' : 'Khách hàng'}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      aria-label={`In-App ${ev.label}`}
                      disabled={!config.channels.inAppEnabled}
                      checked={ev.inApp}
                      onChange={(e) =>
                        setConfig((prev) =>
                          prev
                            ? {
                                ...prev,
                                events: prev.events.map((item) => {
                                  if (item.eventKey !== ev.eventKey) return item;
                                  const nextInApp = e.target.checked;
                                  return {
                                    ...item,
                                    inApp: nextInApp,
                                    enabled: nextInApp || item.email,
                                  };
                                }),
                              }
                            : prev
                        )
                      }
                      className="w-4 h-4 rounded border-slate-300 text-[#0050cd] disabled:opacity-40"
                    />
                  </td>

                  <td className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      aria-label={`Email ${ev.label}`}
                      disabled={!config.channels.emailEnabled}
                      checked={ev.email}
                      onChange={(e) =>
                        setConfig((prev) =>
                          prev
                            ? {
                                ...prev,
                                events: prev.events.map((item) => {
                                  if (item.eventKey !== ev.eventKey) return item;
                                  const nextEmail = e.target.checked;
                                  return {
                                    ...item,
                                    email: nextEmail,
                                    enabled: item.inApp || nextEmail,
                                  };
                                }),
                              }
                            : prev
                        )
                      }
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 disabled:opacity-40"
                    />
                  </td>

                  <td className="py-3 px-3">
                    <span className="text-slate-700 font-medium">
                      {TIMING_LABELS[ev.sendTiming]}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => setEditingEvent(ev)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-500 hover:text-[#0050cd] text-slate-700 font-bold cursor-pointer transition-colors"
                    >
                      Sửa mẫu &amp; Xem trước
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalRecords={filteredEvents.length}
          totalPages={totalPages}
          currentPage={safePage}
          currentCount={paginatedEvents.length}
          recordLabel="sự kiện"
          pageSize={pageSize}
          pageSizeOptions={[6, 10, 20]}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      <NotificationTemplateModal
        event={editingEvent}
        onClose={() => setEditingEvent(null)}
        onSave={(updatedEvent) => {
          setConfig((prev) =>
            prev
              ? {
                  ...prev,
                  events: prev.events.map((item) =>
                    item.eventKey === updatedEvent.eventKey ? updatedEvent : item
                  ),
                }
              : prev
          );
          setEditingEvent(null);
          toast.success(`Đã cập nhật mẫu cho "${updatedEvent.label}" (bấm Lưu để áp dụng).`);
        }}
      />

      <UnsavedChangesBar
        isDirty={isDirty}
        saving={saving}
        saveLabel="Lưu cấu hình thông báo"
        onDiscard={() => setConfig(savedConfig)}
        pendingHref={pendingHref}
        onConfirmLeave={confirmLeave}
        onCancelLeave={cancelLeave}
      />
    </form>
  );
}

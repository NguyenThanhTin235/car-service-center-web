'use client';

import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import LogoUploaderCard from '@/components/admin/system-config/LogoUploaderCard';
import MaintenanceConfirmModal from '@/components/admin/system-config/MaintenanceConfirmModal';
import UnsavedChangesBar from '@/components/admin/system-config/UnsavedChangesBar';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import {
  DEFAULT_MAINTENANCE_CONFIG,
  MaintenanceConfig,
  MaintenanceRuntimeState,
  fetchMaintenanceRuntime,
  fetchWorkshopConfig,
  updateMaintenanceConfig,
} from '@/lib/api/system-config.api';

function toLocalInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function fromLocalInputValue(val: string): string | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default function AdminMaintenanceConfigPage() {
  const [config, setConfig] = useState<MaintenanceConfig>(DEFAULT_MAINTENANCE_CONFIG);
  const [savedConfig, setSavedConfig] = useState<MaintenanceConfig>(DEFAULT_MAINTENANCE_CONFIG);
  const [runtime, setRuntime] = useState<MaintenanceRuntimeState | null>(null);
  const [workshopLogo, setWorkshopLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'activate' | 'deactivate' | null>(null);

  const { isDirty, pendingHref, confirmLeave, cancelLeave } = useUnsavedChangesGuard(
    config,
    savedConfig
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rt, workshop] = await Promise.all([
        fetchMaintenanceRuntime(),
        fetchWorkshopConfig().catch(() => null),
      ]);
      setRuntime(rt);
      setConfig(rt.config);
      setSavedConfig(rt.config);
      if (workshop?.logoUrl) setWorkshopLogo(workshop.logoUrl);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Không thể tải cấu hình chế độ bảo trì.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const persistMaintenance = async (nextConfig: MaintenanceConfig, successMsg: string) => {
    setSaving(true);
    try {
      const updatedRt = await updateMaintenanceConfig(nextConfig);
      setRuntime(updatedRt);
      setConfig(updatedRt.config);
      setSavedConfig(updatedRt.config);
      toast.success(successMsg);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Lỗi khi lưu cấu hình bảo trì.');
    } finally {
      setSaving(false);
      setConfirmMode(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistMaintenance(config, 'Đã lưu cấu hình & lịch hẹn bảo trì thành công!');
  };

  const handleSyncContactFromWorkshop = async () => {
    try {
      const workshop = await fetchWorkshopConfig();
      setWorkshopLogo(workshop.logoUrl);
      setConfig((prev) => ({
        ...prev,
        supportHotline: workshop.hotline,
        supportEmail: workshop.contactEmail,
      }));
      toast.success('Đã lấy Hotline và Email hỗ trợ từ Thông tin xưởng.');
    } catch {
      toast.error('Không thể tải thông tin xưởng.');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-slate-100 rounded-2xl border border-slate-200" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 bg-slate-100 rounded-2xl border border-slate-200" />
          <div className="lg:col-span-7 h-96 bg-slate-100 rounded-2xl border border-slate-200" />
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
          onClick={loadData}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
        >
          Tải lại cấu hình
        </button>
      </div>
    );
  }

  const effectiveStatus = runtime?.status || 'ONLINE';
  const isMaintenance = effectiveStatus === 'MAINTENANCE';

  return (
    <form onSubmit={handleSaveSettings} noValidate className="flex flex-col min-w-0 w-full space-y-6">
      {/* Hero Maintenance Control */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 shadow-2xs space-y-4 ${
          isMaintenance
            ? 'bg-rose-50/70 border-rose-200'
            : effectiveStatus === 'PRE_MAINTENANCE_WARNING'
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-bold text-slate-600">Trạng thái hiện tại:</span>
            <span
              data-testid="maintenance-status-badge"
              className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide border ${
                isMaintenance
                  ? 'bg-rose-600 text-white border-rose-700'
                  : effectiveStatus === 'PRE_MAINTENANCE_WARNING'
                    ? 'bg-amber-500 text-white border-amber-600'
                    : effectiveStatus === 'SCHEDULED'
                      ? 'bg-blue-100 text-[#0050cd] border-blue-200'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}
            >
              {isMaintenance
                ? 'Đang bảo trì'
                : effectiveStatus === 'PRE_MAINTENANCE_WARNING'
                  ? 'Sắp bảo trì'
                  : effectiveStatus === 'SCHEDULED'
                    ? 'Đã hẹn giờ'
                    : 'Đang hoạt động'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isMaintenance ? (
              <button
                type="button"
                onClick={() => setConfirmMode('deactivate')}
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Đưa Website hoạt động trở lại
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmMode('activate')}
                className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Bật chế độ bảo trì ngay
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              A. Hẹn giờ Bảo trì &amp; Cảnh báo sớm
            </h2>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.scheduleEnabled}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, scheduleEnabled: e.target.checked }))
                }
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#0050cd]"
              />
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Bật lịch hẹn giờ bảo trì tự động
                </span>
                <span className="block text-[11px] text-slate-500">
                  Hệ thống tự phát thông báo đếm ngược trên các trang khác trước khi chuyển sang bảo trì.
                </span>
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Thời gian bắt đầu bảo trì
                </label>
                <input
                  type="datetime-local"
                  value={toLocalInputValue(config.scheduledStartAt)}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      scheduledStartAt: fromLocalInputValue(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Thời gian dự kiến hoàn thành
                </label>
                <input
                  type="datetime-local"
                  value={toLocalInputValue(config.estimatedEndAt)}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      estimatedEndAt: fromLocalInputValue(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Thông báo trước khi bảo trì (phút)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[5, 15, 30, 60, 120].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, notifyBeforeMinutes: mins }))}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                      config.notifyBeforeMinutes === mins
                        ? 'bg-[#0050cd] border-[#0050cd] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {mins}p
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={1440}
                value={config.notifyBeforeMinutes}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    notifyBeforeMinutes: Math.max(1, Math.min(1440, Number(e.target.value) || 1)),
                  }))
                }
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.autoResumeAtEnd}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, autoResumeAtEnd: e.target.checked }))
                }
                className="w-4 h-4 rounded border-slate-300 text-emerald-600"
              />
              <span className="text-xs font-semibold text-slate-700">
                Tự động mở lại Website khi đến giờ dự kiến hoàn thành
              </span>
            </label>
          </section>

          <div className="hidden lg:flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConfig((prev) => ({
                  ...DEFAULT_MAINTENANCE_CONFIG,
                  enabled: prev.enabled,
                }));
                toast.success('Đã nạp lại thông số bảo trì mặc định (chưa lưu).');
              }}
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              Khôi phục mặc định
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
            </button>
          </div>
        </div>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-extrabold text-slate-900">
                B. Nội dung &amp; Hỗ trợ khách hàng
              </h2>
              <button
                type="button"
                onClick={handleSyncContactFromWorkshop}
                className="text-xs font-bold text-[#0050cd] hover:underline cursor-pointer"
              >
                Lấy từ Thông tin xưởng
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tiêu đề thông báo bảo trì *
              </label>
              <input
                type="text"
                value={config.title}
                onChange={(e) => setConfig((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nội dung thông báo *
              </label>
              <textarea
                rows={3}
                value={config.message}
                onChange={(e) => setConfig((prev) => ({ ...prev, message: e.target.value }))}
                className="w-full p-3 rounded-xl border border-slate-200 text-xs leading-relaxed focus:border-blue-600 outline-none"
              />
            </div>

            <LogoUploaderCard
              label="Hình ảnh / Banner bảo trì riêng (Tùy chọn)"
              value={config.bannerUrl}
              onChange={(url) => setConfig((prev) => ({ ...prev, bannerUrl: url }))}
              aspect="wide"
              emptyTitle="Mặc định dùng Logo"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hotline hỗ trợ
                </label>
                <input
                  type="text"
                  value={config.supportHotline}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, supportHotline: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email hỗ trợ
                </label>
                <input
                  type="email"
                  value={config.supportEmail}
                  onChange={(e) => setConfig((prev) => ({ ...prev, supportEmail: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
          </section>
      </div>

      <div className="flex lg:hidden flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => {
            setConfig((prev) => ({
              ...DEFAULT_MAINTENANCE_CONFIG,
              enabled: prev.enabled,
            }));
            toast.success('Đã nạp lại thông số bảo trì mặc định (chưa lưu).');
          }}
          className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
        >
          Khôi phục mặc định
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
        </button>
      </div>

      <MaintenanceConfirmModal
        mode={confirmMode}
        isLoading={saving}
        onCancel={() => setConfirmMode(null)}
        onConfirm={() => {
          if (confirmMode === 'activate') {
            void persistMaintenance(
              { ...config, enabled: true },
              'Đã bật Chế độ Bảo trì Website thành công!'
            );
          } else {
            void persistMaintenance(
              { ...config, enabled: false, scheduleEnabled: false },
              'Website đã hoạt động trở lại bình thường!'
            );
          }
        }}
      />

      <UnsavedChangesBar
        isDirty={isDirty}
        saving={saving}
        saveLabel="Lưu cấu hình bảo trì"
        onDiscard={() => setConfig(savedConfig)}
        pendingHref={pendingHref}
        onConfirmLeave={confirmLeave}
        onCancelLeave={cancelLeave}
      />
    </form>
  );
}

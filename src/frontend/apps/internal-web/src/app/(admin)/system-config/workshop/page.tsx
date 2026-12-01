'use client';

import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import AddressAutocompleteInput from '@/components/shared/AddressAutocompleteInput';
import InteractiveMapPinPicker from '@/components/admin/system-config/InteractiveMapPinPicker';
import UnsavedChangesBar from '@/components/admin/system-config/UnsavedChangesBar';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import {
  DEFAULT_WORKSHOP_CONFIG,
  WorkshopConfig,
  fetchWorkshopConfig,
  updateWorkshopConfig,
} from '@/lib/api/system-config.api';

export default function AdminWorkshopConfigPage() {
  const [config, setConfig] = useState<WorkshopConfig>(DEFAULT_WORKSHOP_CONFIG);
  const [savedConfig, setSavedConfig] = useState<WorkshopConfig>(DEFAULT_WORKSHOP_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { isDirty, pendingHref, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard(config, savedConfig);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWorkshopConfig();
      setConfig(data);
      setSavedConfig(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải thông tin xưởng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const fullAddressPreview = [config.streetAddress, config.ward, config.district, config.province]
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(', ');

  const hasCoordinates =
    typeof config.latitude === 'number' &&
    Number.isFinite(config.latitude) &&
    typeof config.longitude === 'number' &&
    Number.isFinite(config.longitude);

  const mapQuery = hasCoordinates
    ? `${config.latitude},${config.longitude}`
    : fullAddressPreview;

  const autoGoogleMapsUrl = mapQuery
    ? `https://maps.google.com/?q=${encodeURIComponent(mapQuery)}`
    : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: WorkshopConfig = {
        ...config,
        hasBreakTime: false,
        googleMapsUrl: autoGoogleMapsUrl,
      };
      const updated = await updateWorkshopConfig(payload);
      setConfig(updated);
      setSavedConfig(updated);
      toast.success('Đã lưu thông tin xưởng dịch vụ thành công!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Lỗi khi lưu thông tin xưởng.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-80 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-[480px] bg-slate-100 rounded-2xl border border-slate-200" />
          <div className="lg:col-span-8 h-[480px] bg-slate-100 rounded-2xl border border-slate-200" />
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

  return (
    <form onSubmit={handleSave} noValidate className="flex flex-col min-w-0 w-full space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (4 cols): Identity + Contact */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              A. Thông tin nhận diện
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên xưởng dịch vụ *
              </label>
              <input
                type="text"
                value={config.workshopName}
                onChange={(e) => setConfig((prev) => ({ ...prev, workshopName: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên doanh nghiệp / pháp lý *
              </label>
              <input
                type="text"
                value={config.legalEntityName}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, legalEntityName: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mã số thuế *</label>
              <input
                type="text"
                value={config.taxCode}
                onChange={(e) => setConfig((prev) => ({ ...prev, taxCode: e.target.value }))}
                placeholder="0316892451"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono tabular-nums focus:border-blue-600 outline-none"
              />
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              C. Thông tin liên hệ
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hotline *</label>
              <input
                type="text"
                value={config.hotline}
                onChange={(e) => setConfig((prev) => ({ ...prev, hotline: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono tabular-nums focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email liên hệ *</label>
              <input
                type="email"
                value={config.contactEmail}
                onChange={(e) => setConfig((prev) => ({ ...prev, contactEmail: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Người đại diện liên hệ
              </label>
              <input
                type="text"
                value={config.representativeName}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, representativeName: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs focus:border-blue-600 outline-none"
              />
            </div>
          </section>
        </div>

        {/* Right Column (8 cols): Address */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              B. Thông tin địa chỉ &amp; Định vị Google Maps
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tỉnh / Thành phố</label>
                <input
                  type="text"
                  value={config.province}
                  onChange={(e) => setConfig((prev) => ({ ...prev, province: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quận / Huyện</label>
                <input
                  type="text"
                  value={config.district}
                  onChange={(e) => setConfig((prev) => ({ ...prev, district: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phường / Xã</label>
                <input
                  type="text"
                  value={config.ward}
                  onChange={(e) => setConfig((prev) => ({ ...prev, ward: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Địa chỉ chi tiết (Số nhà, tên đường)
              </label>
              <AddressAutocompleteInput
                value={config.streetAddress}
                onChange={(val) => setConfig((prev) => ({ ...prev, streetAddress: val }))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
                  <span className="material-symbols-outlined text-[18px] text-[#0050cd] shrink-0" aria-hidden="true">
                    location_on
                  </span>
                  <span className="font-semibold truncate">
                    {fullAddressPreview || 'Chưa nhập địa chỉ đầy đủ'}
                  </span>
                </div>
                {autoGoogleMapsUrl && (
                  <a
                    href={autoGoogleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-[#0050cd] hover:underline shrink-0"
                  >
                    Mở Google Maps ↗
                  </a>
                )}
              </div>

              <InteractiveMapPinPicker
                latitude={config.latitude}
                longitude={config.longitude}
                onChange={(lat, lng) =>
                  setConfig((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                }
              />
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConfig(DEFAULT_WORKSHOP_CONFIG);
                toast.success('Đã nạp lại thông tin xưởng mặc định (chưa lưu).');
              }}
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              Khôi phục mặc định
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {saving ? 'progress_activity' : 'save'}
              </span>
              <span>{saving ? 'Đang lưu...' : 'Lưu thông tin xưởng'}</span>
            </button>
          </div>
        </div>
      </div>

      <UnsavedChangesBar
        isDirty={isDirty}
        saving={saving}
        saveLabel="Lưu thông tin xưởng"
        onDiscard={() => setConfig(savedConfig)}
        pendingHref={pendingHref}
        onConfirmLeave={confirmLeave}
        onCancelLeave={cancelLeave}
      />
    </form>
  );
}

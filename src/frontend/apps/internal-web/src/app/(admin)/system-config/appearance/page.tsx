'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/shared/ConfirmModal';
import LogoUploaderCard from '@/components/admin/system-config/LogoUploaderCard';
import ColorTokenField, {
  getContrastRatio,
} from '@/components/admin/system-config/ColorTokenField';
import UnsavedChangesBar from '@/components/admin/system-config/UnsavedChangesBar';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import {
  AppearanceConfig,
  DEFAULT_APPEARANCE_CONFIG,
  PrimaryFontOption,
  SecondaryFontOption,
  fetchAppearanceConfig,
  updateAppearanceConfig,
} from '@/lib/api/system-config.api';

export default function AdminAppearanceConfigPage() {
  const [config, setConfig] = useState<AppearanceConfig>(DEFAULT_APPEARANCE_CONFIG);
  const [savedConfig, setSavedConfig] = useState<AppearanceConfig>(DEFAULT_APPEARANCE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const { isDirty, pendingHref, confirmLeave, cancelLeave } = useUnsavedChangesGuard(
    config,
    savedConfig
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAppearanceConfig();
      setConfig(data);
      setSavedConfig(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Không thể tải cấu hình giao diện website.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const contrastRatio = useMemo(
    () => getContrastRatio(config.colors.text, config.colors.background),
    [config.colors.background, config.colors.text]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateAppearanceConfig(config);
      setConfig(updated);
      setSavedConfig(updated);
      toast.success('Đã lưu cấu hình giao diện Website thành công!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Lỗi khi lưu cấu hình giao diện.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-80 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-[520px] bg-slate-100 rounded-2xl border border-slate-200" />
          <div className="lg:col-span-5 h-[520px] bg-slate-100 rounded-2xl border border-slate-200" />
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              A. Branding (Nhận diện Website)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LogoUploaderCard
                label="Logo Website"
                aspect="wide"
                value={config.logoUrl}
                onChange={(url) => setConfig((prev) => ({ ...prev, logoUrl: url }))}
                emptyTitle="Logo ngang"
              />
              <LogoUploaderCard
                label="Favicon (32x32)"
                value={config.faviconUrl}
                onChange={(url) => setConfig((prev) => ({ ...prev, faviconUrl: url }))}
                emptyTitle="Icon tab"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên Website *</label>
                <input
                  type="text"
                  value={config.siteName}
                  onChange={(e) => setConfig((prev) => ({ ...prev, siteName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tên thương hiệu hiển thị *
                </label>
                <input
                  type="text"
                  value={config.brandDisplayName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, brandDisplayName: e.target.value }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
                />
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-extrabold text-slate-900">B. Color Theme (Bảng màu)</h2>
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    colors: { ...DEFAULT_APPEARANCE_CONFIG.colors },
                  }))
                }
                className="text-xs font-bold text-[#0050cd] hover:underline cursor-pointer"
              >
                Khôi phục màu mặc định
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ColorTokenField
                label="Primary Color"
                value={config.colors.primary}
                defaultValue={DEFAULT_APPEARANCE_CONFIG.colors.primary}
                onChange={(hex) =>
                  setConfig((prev) => ({ ...prev, colors: { ...prev.colors, primary: hex } }))
                }
              />
              <ColorTokenField
                label="Secondary Color"
                value={config.colors.secondary}
                defaultValue={DEFAULT_APPEARANCE_CONFIG.colors.secondary}
                onChange={(hex) =>
                  setConfig((prev) => ({ ...prev, colors: { ...prev.colors, secondary: hex } }))
                }
              />
              <ColorTokenField
                label="Accent Color"
                value={config.colors.accent}
                defaultValue={DEFAULT_APPEARANCE_CONFIG.colors.accent}
                onChange={(hex) =>
                  setConfig((prev) => ({ ...prev, colors: { ...prev.colors, accent: hex } }))
                }
              />
              <ColorTokenField
                label="Background Color"
                value={config.colors.background}
                defaultValue={DEFAULT_APPEARANCE_CONFIG.colors.background}
                onChange={(hex) =>
                  setConfig((prev) => ({ ...prev, colors: { ...prev.colors, background: hex } }))
                }
              />
              <ColorTokenField
                label="Text Color"
                value={config.colors.text}
                defaultValue={DEFAULT_APPEARANCE_CONFIG.colors.text}
                onChange={(hex) =>
                  setConfig((prev) => ({ ...prev, colors: { ...prev.colors, text: hex } }))
                }
              />
              <ColorTokenField
                label="Border Color"
                value={config.colors.border}
                defaultValue={DEFAULT_APPEARANCE_CONFIG.colors.border}
                onChange={(hex) =>
                  setConfig((prev) => ({ ...prev, colors: { ...prev.colors, border: hex } }))
                }
              />
            </div>

            <div
              data-testid="wcag-contrast-badge"
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                contrastRatio >= 4.5
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {contrastRatio >= 4.5 ? 'verified' : 'warning'}
              </span>
              <span>
                Độ tương phản chữ / nền:{' '}
                <strong className="font-mono tabular-nums">{contrastRatio}:1</strong>{' '}
                {contrastRatio >= 4.5
                  ? '(Đạt chuẩn dễ đọc WCAG AA)'
                  : '(Cảnh báo tương phản thấp — nên chỉnh đậm hơn)'}
              </span>
            </div>
          </section>
        </div>

        <div className="space-y-6">

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              C. Typography (Kiểu chữ)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Font chữ chính</label>
                <select
                  value={config.typography.primaryFont}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      typography: {
                        ...prev.typography,
                        primaryFont: e.target.value as PrimaryFontOption,
                      },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-blue-600"
                >
                  <option value="Be Vietnam Pro">Be Vietnam Pro</option>
                  <option value="Inter">Inter</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Roboto">Roboto</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Font chữ phụ (Số/Mã)
                </label>
                <select
                  value={config.typography.secondaryFont}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      typography: {
                        ...prev.typography,
                        secondaryFont: e.target.value as SecondaryFontOption,
                      },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold outline-none focus:border-blue-600"
                >
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="IBM Plex Mono">IBM Plex Mono</option>
                  <option value="Space Mono">Space Mono</option>
                  <option value="None">Dùng chung font chính</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kích thước chữ cơ bản
                </label>
                <select
                  value={config.typography.baseFontSizePx}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      typography: {
                        ...prev.typography,
                        baseFontSizePx: Number(e.target.value) as 14 | 15 | 16,
                      },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-mono font-semibold outline-none focus:border-blue-600"
                >
                  <option value={14}>14px (Gọn)</option>
                  <option value={15}>15px (Chuẩn)</option>
                  <option value={16}>16px (Lớn)</option>
                </select>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              D. Website Content (Nội dung &amp; Thông báo trang chủ)
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tiêu đề Website *
              </label>
              <input
                type="text"
                value={config.content.metaTitle}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    content: { ...prev.content, metaTitle: e.target.value },
                  }))
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:border-blue-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả ngắn</label>
              <textarea
                rows={2}
                value={config.content.metaDescription}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    content: { ...prev.content, metaDescription: e.target.value },
                  }))
                }
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:border-blue-600 outline-none"
              />
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.content.showAnnouncement}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      content: { ...prev.content, showAnnouncement: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-[#0050cd]"
                />
                <span className="text-xs font-bold text-slate-800">
                  Hiển thị dải thông báo trên trang chủ
                </span>
              </label>
              <input
                type="text"
                value={config.content.homepageAnnouncement}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    content: { ...prev.content, homepageAnnouncement: e.target.value },
                  }))
                }
                placeholder="VD: Miễn phí kiểm tra 24 hạng mục an toàn khi đặt lịch online!"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
          </section>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
        >
          Khôi phục mặc định
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {saving ? 'progress_activity' : 'save'}
          </span>
          <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
        </button>
      </div>

      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Khôi phục giao diện mặc định?"
        message="Toàn bộ màu sắc, kiểu chữ và nội dung trang chủ sẽ được đưa về giá trị mặc định ban đầu của AutoCare Pro (bạn vẫn cần bấm Lưu thay đổi để áp dụng)."
        confirmText="Khôi phục mặc định"
        cancelText="Hủy"
        onConfirm={() => {
          setConfig(DEFAULT_APPEARANCE_CONFIG);
          setConfirmResetOpen(false);
          toast.success('Đã khôi phục thông số giao diện mặc định (chưa lưu).');
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <UnsavedChangesBar
        isDirty={isDirty}
        saving={saving}
        saveLabel="Lưu thay đổi"
        onDiscard={() => setConfig(savedConfig)}
        pendingHref={pendingHref}
        onConfirmLeave={confirmLeave}
        onCancelLeave={cancelLeave}
      />
    </form>
  );
}

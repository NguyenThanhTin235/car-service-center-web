'use client';

import React from 'react';
import { AppearanceConfig } from '@/lib/api/system-config.api';

interface AppearanceLivePreviewProps {
  config: AppearanceConfig;
}

export default function AppearanceLivePreview({ config }: AppearanceLivePreviewProps) {
  const { colors, typography, content, brandDisplayName, siteName, logoUrl, faviconUrl } = config;
  const primaryFont = `"${typography.primaryFont}", "Be Vietnam Pro", sans-serif`;
  const secondaryFont =
    typography.secondaryFont === 'None'
      ? primaryFont
      : `"${typography.secondaryFont}", "JetBrains Mono", monospace`;

  const previewStyle = {
    '--preview-primary': colors.primary,
    '--preview-secondary': colors.secondary,
    '--preview-accent': colors.accent,
    '--preview-bg': colors.background,
    '--preview-text': colors.text,
    '--preview-border': colors.border,
    fontFamily: primaryFont,
    fontSize: `${typography.baseFontSizePx}px`,
  } as React.CSSProperties;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#0050cd]" aria-hidden="true">
            visibility
          </span>
          <span className="text-xs font-extrabold text-slate-800">
            Live Preview — Giao diện Khách hàng
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          {typography.primaryFont} · {typography.baseFontSizePx}px
        </span>
      </div>

      {/* Browser Chrome */}
      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex-1 bg-white rounded-lg border border-slate-200 px-2.5 py-1 flex items-center gap-2 min-w-0">
          {faviconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={faviconUrl} alt="Favicon" className="w-3.5 h-3.5 object-contain shrink-0" />
          ) : (
            <span className="material-symbols-outlined text-[14px] text-slate-400" aria-hidden="true">
              public
            </span>
          )}
          <span className="text-[11px] font-medium text-slate-700 truncate">
            {content.metaTitle || siteName}
          </span>
        </div>
      </div>

      {/* Scoped Preview Surface */}
      <div
        data-testid="appearance-live-preview"
        style={{
          ...previewStyle,
          backgroundColor: 'var(--preview-bg)',
          color: 'var(--preview-text)',
        }}
        className="transition-colors duration-150"
      >
        {content.showAnnouncement && content.homepageAnnouncement.trim() && (
          <div
            style={{ backgroundColor: 'var(--preview-accent)', color: '#ffffff' }}
            className="px-4 py-1.5 text-[11px] font-semibold text-center"
          >
            {content.homepageAnnouncement}
          </div>
        )}

        {/* Navigation Bar */}
        <div
          style={{
            borderBottomColor: 'var(--preview-border)',
            backgroundColor: '#ffffff',
          }}
          className="px-4 py-3 border-b flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={brandDisplayName} className="h-7 w-auto object-contain" />
            ) : (
              <div
                style={{ backgroundColor: 'var(--preview-primary)' }}
                className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  directions_car
                </span>
              </div>
            )}
            <span className="font-bold text-sm truncate">{brandDisplayName || siteName}</span>
          </div>
          <div className="flex items-center gap-3 text-xs opacity-80">
            <span>Dịch vụ</span>
            <span>Đặt lịch</span>
          </div>
        </div>

        {/* Sample Content */}
        <div className="p-4 space-y-3.5">
          {/* Card */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderColor: 'var(--preview-border)',
            }}
            className="rounded-xl border p-4 space-y-2.5 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-sm">Bảo dưỡng định kỳ 20.000 km</span>
              <span
                style={{ backgroundColor: 'var(--preview-secondary)', color: '#ffffff' }}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold"
              >
                Sẵn sàng
              </span>
            </div>
            <p className="text-xs opacity-75 leading-relaxed">
              {content.metaDescription || 'Kiểm tra 24 hạng mục an toàn, thay dầu nhớt tổng hợp.'}
            </p>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-xs opacity-70">Chi phí dự kiến</span>
              <span
                style={{ fontFamily: secondaryFont, color: 'var(--preview-primary)' }}
                className="text-sm font-bold tabular-nums"
              >
                1.450.000 ₫
              </span>
            </div>
          </div>

          {/* Input */}
          <div>
            <label className="block text-xs font-semibold mb-1 opacity-85">Biển số xe mẫu</label>
            <input
              type="text"
              readOnly
              value="51H-992.12"
              style={{
                borderColor: 'var(--preview-border)',
                fontFamily: secondaryFont,
                backgroundColor: '#ffffff',
                color: 'var(--preview-text)',
              }}
              className="w-full h-9 px-3 rounded-lg border text-xs font-semibold outline-none"
            />
          </div>

          {/* Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              style={{ backgroundColor: 'var(--preview-primary)', color: '#ffffff' }}
              className="h-9 px-4 rounded-lg text-xs font-bold shadow-xs"
            >
              Đặt lịch ngay
            </button>
            <button
              type="button"
              style={{
                borderColor: 'var(--preview-border)',
                color: 'var(--preview-text)',
                backgroundColor: '#ffffff',
              }}
              className="h-9 px-3.5 rounded-lg border text-xs font-semibold"
            >
              Xem bảng giá
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

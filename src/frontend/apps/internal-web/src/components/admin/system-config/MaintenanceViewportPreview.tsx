'use client';

import React, { useState } from 'react';
import { MaintenanceConfig } from '@/lib/api/system-config.api';

interface MaintenanceViewportPreviewProps {
  config: MaintenanceConfig;
  workshopLogoUrl?: string | null;
}

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

function formatDateTimeVi(iso: string | null): string {
  if (!iso) return 'Sẽ thông báo ngay khi hoàn tất';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sẽ thông báo ngay khi hoàn tất';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function MaintenanceViewportPreview({
  config,
  workshopLogoUrl,
}: MaintenanceViewportPreviewProps) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');

  const displayImage = config.bannerUrl || (config.useWorkshopLogo ? workshopLogoUrl : null);

  const widthClass =
    viewport === 'mobile'
      ? 'max-w-[360px]'
      : viewport === 'tablet'
        ? 'max-w-[540px]'
        : 'w-full';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#0050cd]" aria-hidden="true">
            devices
          </span>
          <span className="text-xs font-extrabold text-slate-800">
            Xem trước Trang Bảo Trì (Khách hàng)
          </span>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5">
          {(
            [
              { id: 'desktop', label: 'Desktop', icon: 'desktop_windows' },
              { id: 'tablet', label: 'Tablet', icon: 'tablet_mac' },
              { id: 'mobile', label: 'Mobile', icon: 'smartphone' },
            ] as const
          ).map((vp) => (
            <button
              key={vp.id}
              type="button"
              onClick={() => setViewport(vp.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                viewport === vp.id
                  ? 'bg-white text-[#0050cd] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {vp.icon}
              </span>
              <span>{vp.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 bg-slate-100/80 flex justify-center">
        <div
          data-testid="maintenance-viewport-preview"
          data-viewport={viewport}
          className={`${widthClass} w-full bg-[#F6F8FC] rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-200`}
        >
          <div className="p-5 sm:p-7 flex flex-col items-center text-center space-y-4">
            {displayImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayImage}
                alt="Logo bảo trì"
                className="h-14 w-auto object-contain rounded-xl"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  build_circle
                </span>
              </div>
            )}

            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-extrabold uppercase tracking-wider">
              Bảo trì hệ thống
            </span>

            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              {config.title || 'Hệ thống đang bảo trì định kỳ'}
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed max-w-md">
              {config.message || 'Chúng tôi đang nâng cấp hệ thống và sẽ sớm hoạt động trở lại.'}
            </p>

            <div className="w-full rounded-xl bg-white border border-slate-200 p-3 text-left space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Bắt đầu:</span>
                <span className="font-mono font-bold text-slate-800">
                  {config.scheduleEnabled && config.scheduledStartAt
                    ? formatDateTimeVi(config.scheduledStartAt)
                    : 'Đang áp dụng'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Dự kiến hoàn thành:</span>
                <span className="font-mono font-bold text-[#0050cd]">
                  {formatDateTimeVi(config.estimatedEndAt)}
                </span>
              </div>
            </div>

            <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
              <div className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0050cd] text-white text-xs font-bold flex items-center justify-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  call
                </span>
                <span className="font-mono">{config.supportHotline || '1900 6868'}</span>
              </div>
              {config.supportEmail && (
                <div className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    mail
                  </span>
                  <span className="truncate">{config.supportEmail}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

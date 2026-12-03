'use client';

import React from 'react';

interface CustomerMaintenanceScreenProps {
  title: string;
  message: string;
  estimatedEndAt: string | null;
  remainingSecondsToEnd: number | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  useWorkshopLogo: boolean;
  supportHotline: string;
  supportEmail: string;
  brandName: string;
}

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

function formatClock(totalSeconds: number | null): string {
  if (totalSeconds === null || totalSeconds <= 0) return '';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function CustomerMaintenanceScreen({
  title,
  message,
  estimatedEndAt,
  remainingSecondsToEnd,
  logoUrl,
  bannerUrl,
  useWorkshopLogo,
  supportHotline,
  supportEmail,
  brandName,
}: CustomerMaintenanceScreenProps) {
  const displayImage = bannerUrl || (useWorkshopLogo ? logoUrl : null);
  const countdownText = formatClock(remainingSecondsToEnd);

  return (
    <div
      data-testid="customer-maintenance-screen"
      className="min-h-screen w-full bg-[#F6F8FC] text-[#0F172A] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-10 text-center space-y-5">
        {displayImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={displayImage}
            alt={brandName}
            className="h-16 w-auto mx-auto object-contain rounded-xl"
          />
        ) : (
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              build_circle
            </span>
          </div>
        )}

        <span className="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-xs font-extrabold uppercase tracking-wider">
          Bảo trì hệ thống
        </span>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {title}
        </h1>

        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 font-medium">Thời gian dự kiến hoạt động lại:</span>
            <span className="font-mono font-bold text-[#0050CD]">
              {formatDateTimeVi(estimatedEndAt)}
            </span>
          </div>
          {countdownText && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
              <span className="text-slate-500 font-medium">Thời gian còn lại dự kiến:</span>
              <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                {countdownText}
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <a
            href={`tel:${(supportHotline || '19006868').replace(/\s+/g, '')}`}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0050CD] hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              call
            </span>
            <span className="font-mono">Hotline: {supportHotline || '1900 6868'}</span>
          </a>

          {supportEmail && (
            <a
              href={`mailto:${supportEmail}`}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                mail
              </span>
              <span>{supportEmail}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

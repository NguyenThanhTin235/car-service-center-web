'use client';

import React, { useState } from 'react';

interface PreMaintenanceBannerProps {
  remainingSeconds: number | null;
  scheduledStartAt: string | null;
  estimatedEndAt: string | null;
}

function formatClock(totalSeconds: number | null): string {
  if (totalSeconds === null || totalSeconds < 0) return '00:00';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export default function PreMaintenanceBanner({
  remainingSeconds,
  scheduledStartAt,
  estimatedEndAt,
}: PreMaintenanceBannerProps) {
  const [minimized, setMinimized] = useState(false);

  const isCritical = remainingSeconds !== null && remainingSeconds <= 120;
  const effectiveMinimized = minimized && !isCritical;

  if (effectiveMinimized) {
    return (
      <div className="fixed bottom-4 left-4 z-50 no-print">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          data-testid="customer-pre-maintenance-pill"
          className="px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-md hover:bg-amber-50 text-amber-900 border border-amber-200 text-xs font-semibold shadow-lg flex items-center gap-2 cursor-pointer transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
          <span>
            Sắp bảo trì sau{' '}
            <strong className="font-mono tabular-nums font-bold text-amber-700">
              {formatClock(remainingSeconds)}
            </strong>
          </span>
        </button>
      </div>
    );
  }

  const startStr = formatTimeShort(scheduledStartAt);
  const endStr = formatTimeShort(estimatedEndAt);

  return (
    <div
      role="status"
      data-testid="customer-pre-maintenance-banner"
      className={`relative z-40 w-full backdrop-blur-md border-b no-print transition-colors ${
        isCritical
          ? 'bg-rose-50/95 text-rose-950 border-rose-200/80'
          : 'bg-amber-50/95 text-amber-950 border-amber-200/80'
      }`}
    >
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
              isCritical ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              schedule
            </span>
          </span>
          <p className="font-medium leading-snug text-slate-700">
            <span className="font-semibold text-slate-900">Thông báo bảo trì:</span>{' '}
            Hệ thống sẽ tạm ngưng sau{' '}
            <span
              className={`inline-flex items-center px-1.5 py-0.5 rounded-md font-mono tabular-nums font-bold border ${
                isCritical
                  ? 'bg-rose-100/90 text-rose-800 border-rose-200'
                  : 'bg-amber-100/90 text-amber-900 border-amber-300/70'
              }`}
            >
              {formatClock(remainingSeconds)}
            </span>
            {startStr && (
              <span className="text-slate-600">
                {' '}
                ({startStr}
                {endStr ? ` – ${endStr}` : ''})
              </span>
            )}
            .{' '}
            <span className="text-slate-600">
              {remainingSeconds !== null && remainingSeconds <= 60
                ? 'Vui lòng không mở giao dịch chuyển khoản VietQR mới lúc này.'
                : 'Quý khách vui lòng hoàn tất đặt lịch hoặc thanh toán đang thực hiện.'}
            </span>
          </p>
        </div>

        {!isCritical && (
          <button
            type="button"
            onClick={() => setMinimized(true)}
            className="px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 border border-amber-200/90 text-[11px] font-semibold shadow-2xs cursor-pointer shrink-0 transition-colors"
          >
            Thu gọn
          </button>
        )}
      </div>
    </div>
  );
}

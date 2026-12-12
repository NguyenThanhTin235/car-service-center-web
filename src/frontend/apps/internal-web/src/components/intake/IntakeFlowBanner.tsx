'use client';

import React from 'react';

interface IntakeFlowBannerProps {
  appointmentsCount: number;
  queuedCount: number;
  onFocusAppointments: () => void;
  onOpenWalkIn: () => void;
  onOpenTowIn: () => void;
  onOpenWarranty: () => void;
}

export default function IntakeFlowBanner({
  appointmentsCount,
  queuedCount,
  onFocusAppointments,
  onOpenWalkIn,
  onOpenTowIn,
  onOpenWarranty,
}: IntakeFlowBannerProps) {
  return (
    <div
      data-testid="intake-flow-banner"
      className="grid grid-cols-1 md:grid-cols-2 gap-3"
    >
      {/* Luồng 1: Từ lịch hẹn đã xác nhận */}
      <button
        type="button"
        onClick={onFocusAppointments}
        className="text-left rounded-2xl p-4 border-2 border-blue-200/80 bg-blue-50/50 hover:bg-blue-50 hover:border-[#0866ff] transition-all flex items-center justify-between gap-3 cursor-pointer"
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0866ff] text-white flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">event_available</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-slate-900">
                1. Từ lịch hẹn đã xác nhận
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-white text-[#0866ff] border border-blue-200">
                {appointmentsCount} hôm nay
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Xe đã đặt lịch trước — nhấn &ldquo;Đánh dấu đã đến&rdquo; để đưa vào hàng đợi ({queuedCount} đang chờ).
            </p>
          </div>
        </div>
        <span className="material-symbols-outlined text-[#0866ff] text-[20px] shrink-0">
          arrow_downward
        </span>
      </button>

      {/* Luồng 2: Khách vãng lai / Cứu hộ / Bảo hành */}
      <div className="rounded-2xl p-4 border-2 border-slate-200/90 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">person_add</span>
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold text-slate-900 block">
              2. Khách vãng lai / Tiếp nhận trực tiếp
            </span>
            <p className="text-xs text-slate-600 mt-0.5">
              Tạo phiếu tiếp nhận mới không cần lịch hẹn trước.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenWalkIn}
            className="h-9 px-3 rounded-xl bg-[#0866ff] hover:bg-[#0050cd] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            + Vãng lai
          </button>
          <button
            type="button"
            onClick={onOpenTowIn}
            className="h-9 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Cứu hộ
          </button>
          <button
            type="button"
            onClick={onOpenWarranty}
            className="h-9 px-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Bảo hành
          </button>
        </div>
      </div>
    </div>
  );
}

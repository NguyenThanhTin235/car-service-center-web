'use client';

import React from 'react';

interface TrackingQuickActionBarProps {
  hasCheckInOrPhotos: boolean;
  quotationStatus?: string | null;
  orderStatus?: string | null;
  quotationGrandTotal?: number | null;
  onOpenCheckIn: () => void;
  onOpenQuotation: () => void;
}

export default function TrackingQuickActionBar({
  hasCheckInOrPhotos,
  quotationStatus,
  orderStatus,
  quotationGrandTotal,
  onOpenCheckIn,
  onOpenQuotation,
}: TrackingQuickActionBarProps) {
  const needsApproval = quotationStatus === 'SENT' || orderStatus === 'PENDING_APPROVAL';
  const hasQuotation = Boolean(quotationStatus);

  if (!hasCheckInOrPhotos && !hasQuotation) {
    return null;
  }

  return (
    <section
      aria-label="Hành động nhanh cho phiếu sửa chữa"
      data-testid="tracking-quick-action-bar"
      className="rounded-2xl bg-surface-container-lowest border border-surface-container-highest p-3 sm:p-4 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
            touch_app
          </span>
          <span>Thao tác nhanh</span>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
          {hasCheckInOrPhotos && (
            <button
              type="button"
              onClick={onOpenCheckIn}
              data-testid="quick-open-2d-btn"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-primary font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                photo_library
              </span>
              <span>Xem biên bản & Ảnh 2D</span>
            </button>
          )}

          {hasQuotation && (
            <button
              type="button"
              onClick={onOpenQuotation}
              data-testid="quick-open-quotation-btn"
              className={`min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                needsApproval
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                  : 'bg-white hover:bg-slate-50 border border-slate-300 text-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {needsApproval ? 'request_quote' : 'receipt_long'}
              </span>
              <span>
                {needsApproval
                  ? `Xem & Phê duyệt báo giá${
                      typeof quotationGrandTotal === 'number'
                        ? ` (${quotationGrandTotal.toLocaleString('vi-VN')} đ)`
                        : ''
                    }`
                  : 'Xem báo giá'}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

'use client';

import React from 'react';

export interface TrackingQuotationSummary {
  quotationNumber: string;
  version?: number;
  status: string;
  grandTotal: number;
  rejectReason?: string | null;
  rejectDetails?: {
    type?: string;
    reason?: string;
  } | null;
}

interface TrackingQuotationBannerProps {
  quotation: TrackingQuotationSummary;
  orderStatus: string;
  onOpenModal: () => void;
}

export default function TrackingQuotationBanner({
  quotation,
  orderStatus,
  onOpenModal,
}: TrackingQuotationBannerProps) {
  if (quotation.status === 'SENT' || orderStatus === 'PENDING_APPROVAL') {
    return (
      <section className="animate-fade-in">
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                request_quote
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wide bg-amber-600 text-white">
                  Cần Quý khách xác nhận
                </span>
                <span className="text-xs font-mono tabular-nums font-bold text-amber-800">
                  #{quotation.quotationNumber}
                  {quotation.version !== undefined ? ` (v${quotation.version})` : ''}
                </span>
              </div>
              <h3 className="text-lg font-bold leading-tight text-amber-950">
                Bảng báo giá dịch vụ đã được gửi & đang chờ Quý khách phê duyệt
              </h3>
              <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                Dự toán tổng chi phí:{' '}
                <strong className="text-amber-950 font-mono tabular-nums text-base">
                  {quotation.grandTotal.toLocaleString()} đ
                </strong>{' '}
                (Chính sách 0% thuế VAT). Quý khách vui lòng kiểm tra và duyệt để xưởng bắt đầu thi công.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenModal}
              className="w-full md:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-sm hover:bg-amber-700 active:scale-[0.98] transition-all shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                visibility
              </span>
              <span>Xem chi tiết & Phê duyệt</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (quotation.status === 'APPROVED') {
    return (
      <section className="animate-fade-in">
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900 shadow-2xs">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <div>
              <p className="font-bold">
                Báo giá #{quotation.quotationNumber} đã được phê duyệt
              </p>
              <p className="text-emerald-700 text-xs mt-0.5">
                Tổng thanh toán dự kiến:{' '}
                <strong className="font-mono tabular-nums">
                  {quotation.grandTotal.toLocaleString()} đ
                </strong>
                . Đội ngũ kỹ thuật đang tiếp tục thực hiện theo kế hoạch.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenModal}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">receipt</span>
            Xem lại báo giá đã duyệt
          </button>
        </div>
      </section>
    );
  }

  if (quotation.status === 'REJECTED') {
    let isCancel = false;
    let rejectNote = quotation.rejectReason || '';
    if (quotation.rejectDetails) {
      isCancel = quotation.rejectDetails.type === 'CANCEL';
      rejectNote = quotation.rejectDetails.reason || rejectNote;
    } else if (quotation.rejectReason) {
      try {
        const p = JSON.parse(quotation.rejectReason);
        if (p?.type === 'CANCEL') isCancel = true;
        if (p?.reason) rejectNote = p.reason;
      } catch {
        // plain string
      }
    }

    return (
      <section className="animate-fade-in">
        {isCancel ? (
          <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-rose-950 shadow-2xs">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">directions_car</span>
              </div>
              <div>
                <p className="font-bold text-rose-900">
                  Quý khách đã từ chối dịch vụ & Yêu cầu nhận lại xe
                </p>
                <p className="text-rose-700 text-xs mt-0.5">
                  Lý do: <i>&ldquo;{rejectNote}&rdquo;</i>. Cố vấn dịch vụ đang hoàn tất thủ tục xuất trả xe tại sảnh tiếp nhận.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenModal}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-rose-300 text-rose-800 hover:bg-rose-100 font-semibold text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">info</span>
              Xem lại phản hồi
            </button>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-950 shadow-2xs">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">edit_note</span>
              </div>
              <div>
                <p className="font-bold text-amber-900">
                  Quý khách đã yêu cầu điều chỉnh báo giá #{quotation.quotationNumber}
                </p>
                <p className="text-amber-800 text-xs mt-0.5">
                  Yêu cầu: <i>&ldquo;{rejectNote}&rdquo;</i>. Cố vấn đang điều chỉnh và sẽ gửi phương án mới sớm nhất.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenModal}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-semibold text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">info</span>
              Xem chi tiết phản hồi
            </button>
          </div>
        )}
      </section>
    );
  }

  return null;
}

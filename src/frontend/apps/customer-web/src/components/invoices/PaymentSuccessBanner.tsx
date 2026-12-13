'use client';

import React from 'react';
import Link from 'next/link';

export interface RecentlyPaidInvoiceInfo {
  id: number;
  invoiceNumber: string;
  amountDue: number;
  licensePlate?: string;
}

interface PaymentSuccessBannerProps {
  invoice: RecentlyPaidInvoiceInfo;
  downloadingPdf: boolean;
  onDownloadPdf: (id: number, invoiceNumber: string) => void;
  onDismiss: () => void;
}

export default function PaymentSuccessBanner({
  invoice,
  downloadingPdf,
  onDownloadPdf,
  onDismiss,
}: PaymentSuccessBannerProps) {
  return (
    <div
      role="status"
      data-testid="payment-success-banner"
      className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            check_circle
          </span>
        </div>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-emerald-900">
            Hóa đơn #{invoice.invoiceNumber} đã được thanh toán thành công
          </h2>
          <p className="text-xs sm:text-sm text-emerald-800 mt-0.5 leading-relaxed">
            {invoice.licensePlate ? `Xe ${invoice.licensePlate} • ` : ''}
            Số tiền đã quyết toán:{' '}
            <strong className="font-mono tabular-nums">
              {invoice.amountDue.toLocaleString('vi-VN')} đ
            </strong>
            . Quý khách có thể xem hồ sơ kỹ thuật, tải PDF hoặc kiểm tra hạn bảo hành ngay bên cạnh.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onDownloadPdf(invoice.id, invoice.invoiceNumber)}
          disabled={downloadingPdf}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100/60 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            download
          </span>
          <span>{downloadingPdf ? 'Đang tải...' : 'Tải hóa đơn PDF'}</span>
        </button>

        <Link
          href="/customer/history"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            history
          </span>
          <span>Xem lịch sử & Tải PDF</span>
        </Link>

        <Link
          href="/customer/warranty"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100/60 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            verified_user
          </span>
          <span>Kiểm tra bảo hành</span>
        </Link>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo thanh toán thành công"
          className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
    </div>
  );
}

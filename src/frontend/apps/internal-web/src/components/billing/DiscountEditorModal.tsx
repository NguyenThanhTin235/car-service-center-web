'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { updateInvoiceDraft } from '@/lib/api/invoice.api';
import { useBackdropClose } from '@/hooks/useBackdropClose';
import { parsePercentInput, parseVndMoneyInput } from '@/lib/utils/number-input';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoiceId: number;
  subtotal: number;
  currentDiscount: number;
  currentReason?: string | null;
  onSuccess: () => void;
}

export default function DiscountEditorModal({
  isOpen,
  onClose,
  invoiceId,
  subtotal,
  currentDiscount,
  currentReason,
  onSuccess,
}: Props) {
  const backdropProps = useBackdropClose(onClose);
  const [mode, setMode] = useState<'AMOUNT' | 'PERCENT'>('AMOUNT');
  const [amountInput, setAmountInput] = useState<string>(String(currentDiscount || 0));
  const [percentInput, setPercentInput] = useState<string>('0');
  const [discountReason, setDiscountReason] = useState<string>(currentReason || '');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setAmountInput(String(currentDiscount || 0));
        setDiscountReason(currentReason || '');
        setReasonError(null);
        setMode('AMOUNT');
        setPercentInput('0');
      });
    }
  }, [isOpen, currentDiscount, currentReason]);

  if (!isOpen) return null;

  const formatMoney = (val: number) => (Number(val) || 0).toLocaleString('vi-VN') + ' đ';

  // Kiểm tra tính hợp lệ thời gian thực trên UI (hỗ trợ cả số thuần lẫn định dạng '1.600.000đ', '-5%', '105%')
  const parsedAmountRaw = parseVndMoneyInput(amountInput);
  const parsedAmount = parsedAmountRaw === null ? 0 : parsedAmountRaw;
  const parsedPercentRaw = parsePercentInput(percentInput);
  const parsedPercent = parsedPercentRaw === null ? 0 : parsedPercentRaw;

  let discountError: string | null = null;
  if (mode === 'AMOUNT') {
    if (Number.isNaN(parsedAmount)) {
      discountError = 'Số tiền chiết khấu không hợp lệ';
    } else if (parsedAmount < 0) {
      discountError = 'Số tiền chiết khấu không được âm';
    } else if (parsedAmount > subtotal) {
      discountError = 'Số tiền chiết khấu không được vượt quá tổng tiền dịch vụ';
    }
  } else {
    if (Number.isNaN(parsedPercent) || parsedPercent < 0 || parsedPercent > 100) {
      discountError = 'Tỷ lệ chiết khấu phải nằm trong khoảng từ 0% đến 100%';
    }
  }

  // Khi dữ liệu lỗi -> giữ nguyên số liệu hóa đơn ban đầu, không áp giá trị sai vào bảng tạm tính
  const baselineDiscount = Math.max(0, Number(currentDiscount) || 0);
  const effectiveDiscount = discountError
    ? baselineDiscount
    : mode === 'AMOUNT'
      ? Math.round(parsedAmount)
      : Math.round((subtotal * parsedPercent) / 100);

  const estimatedTotal = Math.max(0, subtotal - effectiveDiscount);
  const isSaveBlocked = submitting || Boolean(discountError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (discountError) {
      return;
    }

    if (effectiveDiscount > 0 && (!discountReason || discountReason.trim().length < 3)) {
      setReasonError('Vui lòng nhập lý do chiết khấu (tối thiểu 3 ký tự)');
      return;
    }

    try {
      setSubmitting(true);
      setReasonError(null);
      const payload: {
        discountReason: string;
        discountAmount?: number;
        discountPercent?: number;
      } = {
        discountReason: discountReason.trim(),
      };

      if (mode === 'AMOUNT') {
        payload.discountAmount = effectiveDiscount;
      } else {
        payload.discountPercent = parsedPercent;
      }

      await updateInvoiceDraft(invoiceId, payload);
      toast.success('Cập nhật mức chiết khấu thành công');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi cập nhật chiết khấu');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chỉnh sửa chiết khấu & giảm trừ"
      {...backdropProps}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-scrim/40 backdrop-blur-xs animate-fade-in"
    >
      <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-outline-variant overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low shrink-0">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">percent</span>
            <h2 className="text-title-md font-bold text-on-surface">Chỉnh sửa chiết khấu & giảm trừ</h2>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Subtotal baseline */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm">
            <span className="text-on-surface-variant">Tổng tiền dịch vụ gốc (Chưa giảm trừ):</span>
            <span className="font-bold text-on-surface text-base font-mono tabular-nums">{formatMoney(subtotal)}</span>
          </div>

          {/* Mode switch */}
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">
              Hình thức chiết khấu
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container-high rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('AMOUNT');
                  setReasonError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'AMOUNT'
                    ? 'bg-surface-container-lowest text-primary shadow-sm font-bold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Số tiền cố định (VNĐ)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('PERCENT');
                  setReasonError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'PERCENT'
                    ? 'bg-surface-container-lowest text-primary shadow-sm font-bold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Theo phần trăm (%)
              </button>
            </div>
          </div>

          {/* Input field */}
          {mode === 'AMOUNT' ? (
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">
                Số tiền giảm trừ (VNĐ) <span className="text-error">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  aria-invalid={Boolean(discountError)}
                  className={`w-full px-3.5 py-2.5 pr-14 rounded-xl border bg-surface-container-lowest outline-none text-base font-semibold font-mono tabular-nums transition-colors ${
                    discountError
                      ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20'
                  }`}
                  placeholder="0"
                />
                <span className="absolute right-3.5 top-3 text-xs text-on-surface-variant font-medium">VNĐ</span>
              </div>
              {discountError ? (
                <div
                  role="alert"
                  className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span>{discountError}</span>
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant mt-1">
                  Không được vượt quá <strong className="font-mono tabular-nums">{formatMoney(subtotal)}</strong>
                </p>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">
                Tỷ lệ giảm trừ (%) <span className="text-error">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={percentInput}
                  onChange={(e) => setPercentInput(e.target.value)}
                  aria-invalid={Boolean(discountError)}
                  className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border bg-surface-container-lowest outline-none text-base font-semibold font-mono tabular-nums transition-colors ${
                    discountError
                      ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20'
                  }`}
                  placeholder="0"
                />
                <span className="absolute right-3.5 top-3 text-xs text-on-surface-variant font-medium">%</span>
              </div>
              {discountError ? (
                <div
                  role="alert"
                  className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span>{discountError}</span>
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant mt-1">
                  Tương đương giảm:{' '}
                  <strong className="text-primary font-mono tabular-nums">{formatMoney(effectiveDiscount)}</strong>
                </p>
              )}
            </div>
          )}

          {/* Reason input */}
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">
              Lý do chiết khấu <span className="text-error">*</span>
            </label>
            <textarea
              rows={2}
              value={discountReason}
              onChange={(e) => {
                setDiscountReason(e.target.value);
                if (reasonError) setReasonError(null);
              }}
              className={`w-full px-3.5 py-2 rounded-xl border bg-surface-container-lowest outline-none text-sm transition-colors ${
                reasonError
                  ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20'
              }`}
              placeholder="Vd: Khách hàng VIP Gold, Ưu đãi khai trương, Bù trừ sự cố trễ hẹn..."
            />
            {reasonError ? (
              <p role="alert" className="text-xs font-semibold text-rose-600 mt-1">
                {reasonError}
              </p>
            ) : (
              <p className="text-xs text-on-surface-variant mt-0.5">
                Bắt buộc nhập lý do để ghi nhận nhật ký kiểm toán (Audit Log)
              </p>
            )}
          </div>

          {/* Realtime summary preview */}
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
            <div className="flex justify-between text-xs text-on-surface-variant">
              <span>{discountError ? 'Tiền giảm trừ hiện tại (giữ nguyên):' : 'Tiền giảm trừ áp dụng:'}</span>
              <span className="font-bold text-error font-mono tabular-nums">- {formatMoney(effectiveDiscount)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-on-surface pt-1 border-t border-primary/10">
              <span>{discountError ? 'Tổng thanh toán hóa đơn (giữ nguyên):' : 'Tổng thanh toán mới:'}</span>
              <span className="text-primary font-mono tabular-nums">{formatMoney(estimatedTotal)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSaveBlocked}
              className="px-5 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-dark transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

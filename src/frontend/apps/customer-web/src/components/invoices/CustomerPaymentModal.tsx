'use client';

import React, { useCallback, useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Icon } from '@car-service-center/ui';
import {
  createSepayPayment,
  getInvoicePaymentStatus,
  simulateQrSuccess,
  SepayPaymentResponse,
} from '@/lib/api/payment.api';
import { formatVnd } from '@/utils/customerHelpers';

interface CustomerPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: {
    id: number;
    invoiceNumber: string;
    amountDue: number;
    licensePlate?: string;
    vehicleName?: string;
  };
  onSuccess: (result?: { isFull: boolean; paidAmount: number; remainingDue: number }) => void;
}

function parseVndAmount(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return Number.NaN;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? Math.round(parsed) : Number.NaN;
}

export default function CustomerPaymentModal({
  isOpen,
  onClose,
  invoice,
  onSuccess,
}: CustomerPaymentModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sepayData, setSepayData] = useState<SepayPaymentResponse | null>(null);
  const [paidState, setPaidState] = useState<{
    isFull: boolean;
    paidAmount: number;
    remainingDue: number;
  } | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [payAmountInput, setPayAmountInput] = useState<string>(() => String(Math.round(invoice.amountDue)));

  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const amountDue = Math.max(0, Math.round(Number(invoice.amountDue) || 0));
  const parsedPayAmount = parseVndAmount(payAmountInput);
  const isPayAmountInvalid =
    Number.isNaN(parsedPayAmount) || parsedPayAmount <= 0 || parsedPayAmount > amountDue;
  const effectivePayAmount = isPayAmountInvalid ? 0 : Math.min(amountDue, parsedPayAmount);
  const remainingAfterSelection = Math.max(0, amountDue - effectivePayAmount);
  const activePayAmount = sepayData ? sepayData.amount : effectivePayAmount;
  const activeRemainingAfter = Math.max(0, amountDue - activePayAmount);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Khởi tạo phiên thanh toán SePay với số tiền đã chọn (thanh toán đủ hoặc một phần)
  const handleStartPayment = useCallback(async () => {
    if (isPayAmountInvalid) {
      setErrorMsg(
        `Số tiền thanh toán phải lớn hơn 0 và không vượt quá số nợ còn lại (${formatVnd(amountDue)}).`
      );
      return;
    }

    try {
      setLoading(true);
      setErrorMsg(null);

      const returnUrl = `${window.location.origin}/customer/invoices?status=success`;
      const cancelUrl = `${window.location.origin}/customer/invoices?status=cancel`;

      const res = await createSepayPayment(invoice.id, returnUrl, cancelUrl, effectivePayAmount);
      setSepayData(res);
    } catch (err: unknown) {
      console.error('Failed to create SePay session:', err);
      const apiErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(apiErr?.response?.data?.message || 'Không thể tạo phiên thanh toán SePay. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [invoice.id, amountDue, effectivePayAmount, isPayAmountInvalid]);

  // Reset state khi mở/đóng modal
  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setPayAmountInput(String(Math.round(invoice.amountDue)));
        setSepayData(null);
        setPaidState(null);
        setErrorMsg(null);
      });
    }
  }, [isOpen, invoice.id, invoice.amountDue]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Polling kiểm tra trạng thái thanh toán khi đã tạo mã QR SePay
  useEffect(() => {
    if (!isOpen || !sepayData || paidState) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }

    const checkStatus = async () => {
      try {
        const statusRes = await getInvoicePaymentStatus(invoice.id);
        const sessionSucceeded =
          statusRes.payment?.id === sepayData.paymentId && statusRes.payment?.status === 'SUCCESS';
        const balanceReduced = Math.round(Number(statusRes.amountDue)) < amountDue;

        if (statusRes.isPaid || sessionSucceeded || balanceReduced) {
          const nextRemaining = Math.max(0, Math.round(Number(statusRes.amountDue)));
          setPaidState({
            isFull: statusRes.isPaid || nextRemaining === 0,
            paidAmount: sepayData.amount,
            remainingDue: nextRemaining,
          });
          if (pollingRef.current) clearInterval(pollingRef.current);
          setTimeout(() => {
            onSuccess({
              isFull: statusRes.isPaid || nextRemaining === 0,
              paidAmount: sepayData.amount,
              remainingDue: nextRemaining,
            });
            onClose();
          }, 2000);
        }
      } catch {
        // Silent error on polling
      }
    };

    pollingRef.current = setInterval(checkStatus, 3000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [isOpen, sepayData, paidState, invoice.id, amountDue, onSuccess, onClose]);

  // Giả lập thanh toán thành công (dành cho môi trường Test / Sandbox)
  const handleSimulateSuccess = async () => {
    if (!sepayData) return;
    try {
      setSimulating(true);
      await simulateQrSuccess(sepayData.paymentId);
      const nextRemaining = Math.max(0, amountDue - sepayData.amount);
      setPaidState({
        isFull: nextRemaining === 0,
        paidAmount: sepayData.amount,
        remainingDue: nextRemaining,
      });
      setTimeout(() => {
        onSuccess({
          isFull: nextRemaining === 0,
          paidAmount: sepayData.amount,
          remainingDue: nextRemaining,
        });
        onClose();
      }, 1500);
    } catch (err: unknown) {
      console.error('Failed to simulate payment:', err);
      const apiErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(apiErr?.response?.data?.message || 'Giả lập thanh toán thất bại');
    } finally {
      setSimulating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thanh toán trực tuyến SePay"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        className={`bg-surface-container-lowest border border-surface-container-highest rounded-3xl shadow-2xl w-full ${
          sepayData ? 'max-w-3xl' : 'max-w-lg'
        } max-h-[90dvh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-150 transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-surface-container-highest flex items-center justify-between bg-surface-container-low">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-primary flex items-center justify-center shadow-2xs">
              <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-on-surface">Thanh toán trực tuyến SePay</h3>
              <p className="text-xs text-on-surface-variant font-mono">
                Hóa đơn <strong className="text-primary">#{invoice.invoiceNumber}</strong>
                {invoice.licensePlate ? ` • Xe ${invoice.licensePlate}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ thanh toán"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-on-surface-variant hover:text-on-surface rounded-lg hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1">
          {/* Lỗi nếu có */}
          {errorMsg && (
            <div className="m-4 sm:m-6 mb-0 p-3 bg-red-50 border border-red-200 rounded-xl text-left text-xs text-red-700 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] text-red-600 shrink-0" aria-hidden="true">error</span>
                <span>{errorMsg}</span>
              </div>
              {!sepayData && !loading && !isPayAmountInvalid && (
                <button
                  type="button"
                  onClick={handleStartPayment}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors shrink-0 cursor-pointer"
                >
                  Thử lại
                </button>
              )}
            </div>
          )}

          {/* Trạng thái đã thanh toán thành công (đủ hoặc từng phần) */}
          {paidState ? (
            <div
              className={`p-8 m-6 border rounded-2xl text-center space-y-2 animate-in zoom-in-95 ${
                paidState.isFull
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-300'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto shadow-xs ${
                  paidState.isFull
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                <span className="material-symbols-outlined text-[28px]">check_circle</span>
              </div>
              <h4
                className={`text-base font-bold ${
                  paidState.isFull ? 'text-emerald-900' : 'text-amber-900'
                }`}
              >
                {paidState.isFull
                  ? 'Thanh toán thành công!'
                  : `Đã thanh toán đợt này ${formatVnd(paidState.paidAmount)}!`}
              </h4>
              <p
                className={`text-xs leading-relaxed ${
                  paidState.isFull ? 'text-emerald-700' : 'text-amber-800'
                }`}
              >
                {paidState.isFull
                  ? 'Hóa đơn đã được quyết toán. Quý khách có thể nhận xe tại quầy dịch vụ.'
                  : `Số dư còn nợ sau đợt này: ${formatVnd(paidState.remainingDue)}. Quý khách có thể thanh toán phần còn lại bất kỳ lúc nào.`}
              </p>
            </div>
          ) : loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
              <p className="text-xs text-on-surface-variant font-medium">Đang khởi tạo mã QR SePay...</p>
            </div>
          ) : sepayData ? (
            /* Layout 2 cột: Mã QR bên trái, Thông tin bên phải */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-4 sm:p-6 items-stretch">
              {/* CỘT TRÁI (Mã QR) */}
              <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-50/80 p-4 rounded-2xl border border-surface-container-highest shadow-2xs text-center">
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                  {sepayData.bankInfo?.qrCodeUrl ? (
                    <Image
                      src={sepayData.bankInfo.qrCodeUrl}
                      alt="VietQR SePay"
                      width={224}
                      height={224}
                      unoptimized
                      className="w-56 h-56 max-w-full aspect-square mx-auto object-contain rounded-lg"
                    />
                  ) : (
                    <div className="w-56 h-56 bg-slate-100 flex items-center justify-center rounded-lg text-slate-400">
                      <span className="material-symbols-outlined text-[48px]">qr_code_2</span>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-2.5 font-medium">
                  Quét mã bằng ứng dụng ngân hàng bất kỳ
                </p>
              </div>

              {/* CỘT PHẢI (Thông tin số tiền, chi tiết chuyển khoản & nút thao tác) */}
              <div className="md:col-span-7 flex flex-col justify-between space-y-3.5 text-left">
                {/* Thông tin số tiền đợt này */}
                <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase font-bold text-outline tracking-wider">
                      {activeRemainingAfter > 0 ? 'Thanh toán đợt này:' : 'Số tiền cần thanh toán:'}
                    </span>
                    <span className="text-2xl font-black text-primary font-mono tabular-nums">
                      {formatVnd(activePayAmount)}
                    </span>
                  </div>
                  {activeRemainingAfter > 0 && (
                    <div className="flex items-center justify-between text-xs text-amber-800 pt-1.5 border-t border-primary/10">
                      <span className="font-medium">Số dư còn nợ sau đợt này:</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatVnd(activeRemainingAfter)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Thông tin chuyển khoản chi tiết */}
                {sepayData.bankInfo && (
                  <div className="p-3 bg-surface-container-low rounded-xl border border-surface-container-highest space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-surface-container-highest">
                      <span className="text-on-surface-variant">Ngân hàng:</span>
                      <span className="font-bold text-on-surface">{sepayData.bankInfo.bankName}</span>
                    </div>

                    <div className="flex items-center justify-between py-1 border-b border-surface-container-highest">
                      <span className="text-on-surface-variant">Số tài khoản:</span>
                      <div className="flex items-center gap-1.5 font-mono font-bold text-primary">
                        <span>{sepayData.bankInfo.accountNumber}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(sepayData.bankInfo!.accountNumber, 'acc')}
                          aria-label="Sao chép số tài khoản"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-surface-container rounded-lg text-on-surface-variant cursor-pointer"
                          title="Sao chép số tài khoản"
                        >
                          {copiedField === 'acc' ? (
                            <Icon name="check" className="text-[16px] text-emerald-600" />
                          ) : (
                            <Icon name="content_copy" className="text-[16px]" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between py-1 border-b border-surface-container-highest">
                      <span className="text-on-surface-variant">Chủ tài khoản:</span>
                      <span className="font-bold text-on-surface uppercase">{sepayData.bankInfo.accountName}</span>
                    </div>

                    <div className="flex items-center justify-between py-1.5 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                      <div>
                        <span className="text-amber-900 font-bold block text-xs">Nội dung chuyển khoản:</span>
                        <span className="text-[10px] text-amber-700">Bắt buộc giữ nguyên nội dung</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono font-extrabold text-amber-900 text-sm">
                        <span>{sepayData.bankInfo.transferContent}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(sepayData.bankInfo!.transferContent, 'content')}
                          aria-label="Sao chép nội dung chuyển khoản"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-amber-100 rounded-lg text-amber-800 cursor-pointer"
                          title="Sao chép nội dung"
                        >
                          {copiedField === 'content' ? (
                            <Icon name="check" className="text-[16px] text-emerald-600" />
                          ) : (
                            <Icon name="content_copy" className="text-[16px]" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Trạng thái lắng nghe webhook tự động */}
                <div className="flex items-center gap-2 text-xs text-primary font-medium py-1 animate-pulse">
                  <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                  <span>Hệ thống đang tự động nhận diện thanh toán...</span>
                </div>

                {/* Nút giả lập thanh toán (dành cho môi trường test) */}
                {process.env.NEXT_PUBLIC_ENABLE_SEPAY_SIMULATE === 'true' && (
                  <button
                    type="button"
                    onClick={handleSimulateSuccess}
                    disabled={simulating}
                    className="w-full py-2 bg-white border border-blue-300 text-blue-700 hover:bg-blue-50 text-xs font-semibold rounded-xl transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">science</span>
                    <span>{simulating ? 'Đang xử lý...' : 'Giả lập thanh toán thành công (Test Sandbox)'}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Bước 1: Chọn số tiền thanh toán (đủ hoặc từng phần) giống role Staff */
            <div className="p-4 sm:p-6 space-y-4 text-left">
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Số nợ còn lại:
                </span>
                <span className="text-xl font-extrabold text-primary font-mono tabular-nums">
                  {formatVnd(amountDue)}
                </span>
              </div>

              <div>
                <label
                  htmlFor="customer-payment-amount"
                  className="block text-sm font-medium text-on-surface mb-1.5"
                >
                  Số tiền thanh toán đợt này <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <input
                    id="customer-payment-amount"
                    type="text"
                    inputMode="numeric"
                    data-testid="customer-payment-amount-input"
                    value={payAmountInput}
                    onChange={(e) => {
                      setPayAmountInput(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    aria-invalid={isPayAmountInvalid}
                    className={`w-full px-3.5 py-2.5 pr-14 rounded-xl border bg-surface-container-lowest outline-none text-base font-bold font-mono tabular-nums transition-colors ${
                      isPayAmountInvalid
                        ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                        : 'border-surface-container-highest focus:border-primary focus:ring-2 focus:ring-primary/20'
                    }`}
                  />
                  <span className="absolute right-3.5 top-3 text-xs text-on-surface-variant font-medium">
                    VNĐ
                  </span>
                </div>

                {/* Quick presets */}
                <div className="flex flex-wrap gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => setPayAmountInput(String(amountDue))}
                    className="px-2.5 py-1.5 text-xs rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-medium transition-colors cursor-pointer"
                  >
                    Thanh toán đủ
                  </button>
                  {amountDue >= 2000 && (
                    <button
                      type="button"
                      onClick={() => setPayAmountInput(String(Math.round(amountDue / 2)))}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-medium transition-colors cursor-pointer"
                    >
                      50% ({formatVnd(Math.round(amountDue / 2))})
                    </button>
                  )}
                  {amountDue > 1000000 && (
                    <button
                      type="button"
                      onClick={() => setPayAmountInput('1000000')}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-medium transition-colors cursor-pointer"
                    >
                      1.000.000 đ
                    </button>
                  )}
                </div>

                {isPayAmountInvalid && (
                  <div
                    role="alert"
                    className="mt-2.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0" aria-hidden="true">
                      error
                    </span>
                    <span>
                      Số tiền thanh toán phải lớn hơn 0 và không vượt quá số nợ còn lại ({formatVnd(amountDue)}).
                    </span>
                  </div>
                )}

                {!isPayAmountInvalid && remainingAfterSelection > 0 && (
                  <div
                    data-testid="customer-partial-payment-summary"
                    className="mt-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>Thanh toán đợt này:</span>
                      <span className="font-mono tabular-nums">{formatVnd(effectivePayAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between font-bold text-amber-800">
                      <span>Số dư còn nợ sau đợt này:</span>
                      <span className="font-mono tabular-nums">{formatVnd(remainingAfterSelection)}</span>
                    </div>
                    <p className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/80">
                      Hóa đơn sẽ chuyển sang <strong>Đang thanh toán dở dang</strong> và <strong>chưa mở khóa bàn giao xe</strong>.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0">verified_user</span>
                <span>
                  Hỗ trợ quét mã QR SePay trên mọi ứng dụng ngân hàng. Quý khách có thể thanh toán toàn bộ hoặc chia làm nhiều đợt.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-surface-container-highest flex items-center justify-between gap-2 bg-surface-container-lowest">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-on-surface-variant hover:text-on-surface rounded-xl hover:bg-surface-container transition cursor-pointer"
            >
              Đóng
            </button>
            {!paidState && sepayData && (
              <button
                type="button"
                onClick={() => {
                  setSepayData(null);
                  setErrorMsg(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-primary border border-primary/30 rounded-xl hover:bg-primary/5 transition cursor-pointer"
              >
                Đổi số tiền
              </button>
            )}
          </div>

          {!paidState && !sepayData && (
            <button
              type="button"
              onClick={handleStartPayment}
              disabled={loading || isPayAmountInvalid}
              className="px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition shadow-sm cursor-pointer flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">
                {loading ? 'progress_activity' : 'qr_code_2'}
              </span>
              <span>
                {loading
                  ? 'Đang tạo mã QR...'
                  : remainingAfterSelection > 0 && !isPayAmountInvalid
                    ? `Tạo mã QR (${formatVnd(effectivePayAmount)})`
                    : 'Tạo mã QR thanh toán'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

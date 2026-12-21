'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { Icon } from '@car-service-center/ui';
import { useBackdropClose } from '@/hooks/useBackdropClose';
import { InvoiceDetail } from '@/lib/api/invoice.api';
import { parseVndMoneyInput } from '@/lib/utils/number-input';
import {
  recordManualPayment,
  createSepayPayment,
  getInvoicePaymentStatus,
  simulateQrSuccess,
  SepayPaymentResponse,
} from '@/lib/api/payment.api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceDetail;
  onSuccess: () => void;
}

export default function PaymentModal({ isOpen, onClose, invoice, onSuccess }: Props) {
  const backdropProps = useBackdropClose(onClose);
  const [tab, setTab] = useState<'CASH' | 'SEPAY'>('CASH');
  const [payAmountInput, setPayAmountInput] = useState<string>(() => String(invoice.amountDue));
  const [tenderedInput, setTenderedInput] = useState<string>(() => String(invoice.amountDue));
  const [submitting, setSubmitting] = useState<boolean>(false);

  // SePay state
  const [sepayLoading, setSepayLoading] = useState<boolean>(false);
  const [sepayData, setSepayData] = useState<SepayPaymentResponse | null>(null);
  const [sepayPaidState, setSepayPaidState] = useState<{
    isFull: boolean;
    paidAmount: number;
    remainingDue: number;
  } | null>(null);
  const [simulating, setSimulating] = useState<boolean>(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = useRef(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSuccessRef = useRef(onSuccess);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onCloseRef.current = onClose;
  }, [onSuccess, onClose]);

  const formatMoney = (val: number) => (Number(val) || 0).toLocaleString('vi-VN') + ' đ';
  const parsedPayAmountRaw = parseVndMoneyInput(payAmountInput);
  const parsedPayAmount = parsedPayAmountRaw === null ? Number.NaN : Math.round(parsedPayAmountRaw);
  const isPayAmountInvalid =
    Number.isNaN(parsedPayAmount) || parsedPayAmount <= 0 || parsedPayAmount > invoice.amountDue;
  const effectivePayAmount = isPayAmountInvalid ? 0 : Math.min(invoice.amountDue, parsedPayAmount);
  const remainingAfterPayment = Math.max(0, invoice.amountDue - effectivePayAmount);
  const activeSepayPayAmount = sepayData ? sepayData.amount : effectivePayAmount;
  const activeSepayRemaining = Math.max(0, invoice.amountDue - activeSepayPayAmount);

  const parsedTenderedRaw = parseVndMoneyInput(tenderedInput);
  const parsedTendered = parsedTenderedRaw === null ? Number.NaN : parsedTenderedRaw;
  const isCashInsufficient =
    tab === 'CASH' &&
    !isPayAmountInvalid &&
    (Number.isNaN(parsedTendered) || parsedTendered < effectivePayAmount);
  const effectiveTendered = Number.isNaN(parsedTendered) ? 0 : parsedTendered;
  const changeAmount = Math.max(0, effectiveTendered - effectivePayAmount);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setPayAmountInput(String(invoice.amountDue));
        setTenderedInput(String(invoice.amountDue));
      });
    }
  }, [isOpen, invoice.amountDue]);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success('Đã sao chép vào bộ nhớ tạm!');
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setCopiedField(null), 2000);
  };

  // Khởi tạo phiên SePay (Hiển thị mã VietQR trực tiếp tại modal, hỗ trợ thu đủ hoặc thu từng phần)
  const handleCreateSepay = useCallback(async () => {
    if (isPayAmountInvalid) {
      toast.error(
        `Số tiền thu đợt này phải lớn hơn 0 và không vượt quá số nợ còn lại (${formatMoney(invoice.amountDue)}).`
      );
      return;
    }
    try {
      setSepayLoading(true);
      const res = await createSepayPayment(invoice.id, effectivePayAmount);
      setSepayData(res);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi tạo phiên SePay');
    } finally {
      setSepayLoading(false);
    }
  }, [invoice.id, invoice.amountDue, effectivePayAmount, isPayAmountInvalid]);

  // Reset SePay state khi đóng modal & dọn dẹp timer
  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => {
        setSepayData(null);
        setSepayPaidState(null);
        setCopiedField(null);
      });
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
        successTimeoutRef.current = null;
      }
    }
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
    };
  }, [isOpen]);

  // Giả lập thanh toán SePay thành công (chỉ cho dev/test)
  const handleSimulateSepay = async () => {
    if (!sepayData) return;
    try {
      setSimulating(true);
      await simulateQrSuccess(sepayData.paymentId);
      const nextRemaining = Math.max(0, invoice.amountDue - sepayData.amount);
      const isFull = nextRemaining === 0;
      setSepayPaidState({
        isFull,
        paidAmount: sepayData.amount,
        remainingDue: nextRemaining,
      });
      if (isFull) {
        toast.success('Giả lập thanh toán SePay thành công! Hóa đơn đã quyết toán.');
      } else {
        toast.success(
          `Đã thu đợt này ${formatMoney(sepayData.amount)}! Còn nợ: ${formatMoney(nextRemaining)}.`
        );
      }
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = setTimeout(() => {
        onSuccessRef.current();
        onCloseRef.current();
      }, 1500);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi giả lập thanh toán');
    } finally {
      setSimulating(false);
    }
  };

  // Polling trạng thái SePay (chống chồng lấn request + tạm dừng khi tab ẩn)
  useEffect(() => {
    if (!isOpen || tab !== 'SEPAY' || !sepayData || sepayPaidState) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }

    const checkStatus = async () => {
      if (document.visibilityState !== 'visible' || inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const res = await getInvoicePaymentStatus(invoice.id);
        const sessionSucceeded =
          res.payment?.id === sepayData.paymentId && res.payment?.status === 'SUCCESS';
        const balanceReduced = Math.round(Number(res.amountDue)) < Math.round(Number(invoice.amountDue));
        if (res.isPaid || sessionSucceeded || balanceReduced) {
          const nextRemaining = Math.max(0, Math.round(Number(res.amountDue)));
          const isFull = res.isPaid || nextRemaining === 0;
          setSepayPaidState({
            isFull,
            paidAmount: sepayData.amount,
            remainingDue: nextRemaining,
          });
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }
          if (isFull) {
            toast.success('Thanh toán SePay thành công! Hóa đơn đã được quyết toán.');
          } else {
            toast.success(
              `Đã thu đợt này ${formatMoney(sepayData.amount)}! Còn nợ: ${formatMoney(nextRemaining)}.`
            );
          }
          if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
          successTimeoutRef.current = setTimeout(() => {
            onSuccessRef.current();
            onCloseRef.current();
          }, 1500);
        }
      } catch {
        // Silent error on polling
      } finally {
        inFlightRef.current = false;
      }
    };

    pollingRef.current = setInterval(checkStatus, 3000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      inFlightRef.current = false;
    };
  }, [isOpen, tab, sepayData, sepayPaidState, invoice.id, invoice.amountDue]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isPayAmountInvalid || isCashInsufficient) {
      return;
    }

    try {
      setSubmitting(true);
      await recordManualPayment(invoice.id, {
        paymentMethod: 'CASH',
        amount: effectivePayAmount,
        tenderedAmount: Math.round(parsedTendered),
      });

      if (remainingAfterPayment > 0) {
        toast.success(
          `Đã thu đợt này ${formatMoney(effectivePayAmount)}! Còn nợ: ${formatMoney(remainingAfterPayment)}.`
        );
      } else {
        toast.success(
          `Ghi nhận thu tiền mặt thành công! Tiền thối: ${formatMoney(changeAmount)}`
        );
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi ghi nhận thanh toán');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thanh toán hóa đơn"
      {...backdropProps}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-scrim/40 backdrop-blur-xs animate-fade-in"
    >
      <div className={`bg-surface-container-lowest rounded-2xl ${tab === 'SEPAY' ? 'max-w-3xl' : 'max-w-lg'} w-full max-h-[90vh] flex flex-col shadow-2xl border border-outline-variant overflow-hidden animate-scale-up transition-all duration-200`}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low shrink-0">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">payments</span>
            <div>
              <h2 className="text-title-md font-bold text-on-surface">Thanh toán hóa đơn</h2>
              <p className="text-xs text-on-surface-variant">
                Mã HĐ: <strong className="font-mono text-primary">{invoice.invoiceNumber}</strong> | Khách: <strong>{invoice.customer.fullName}</strong>
              </p>
            </div>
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

        {/* Tab selection: 2 Tabs (CASH, SEPAY) */}
        <div className="px-4 sm:px-6 pt-4 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-container-high rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('CASH');
                setPayAmountInput(String(invoice.amountDue));
                setTenderedInput(String(invoice.amountDue));
              }}
              className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'CASH'
                  ? 'bg-surface-container-lowest text-primary shadow-sm font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px] shrink-0">point_of_sale</span>
              <span className="truncate">Tiền mặt</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('SEPAY')}
              className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'SEPAY'
                  ? 'bg-surface-container-lowest text-primary shadow-sm font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px] shrink-0">qr_code_2</span>
              <span className="truncate">
                <span className="sm:hidden">VietQR</span>
                <span className="hidden sm:inline">Chuyển khoản VietQR</span>
              </span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {/* Amount due highlight */}
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
              Số tiền cần thu:
            </span>
            <span className="text-xl font-extrabold text-primary font-mono tabular-nums">
              {formatMoney(invoice.amountDue)}
            </span>
          </div>

          {tab === 'SEPAY' ? (
            /* TAB 3: SEPAY VIETQR */
            <div className="space-y-4">
              {sepayLoading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-center">
                  <div className="w-9 h-9 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
                  <p className="text-xs text-on-surface-variant font-medium">Đang tạo mã SePay VietQR...</p>
                </div>
              ) : sepayPaidState ? (
                <div
                  className={`p-8 border rounded-2xl text-center space-y-2 animate-in zoom-in-95 ${
                    sepayPaidState.isFull
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-amber-50 border-amber-300'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto shadow-xs ${
                      sepayPaidState.isFull
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[28px]">check_circle</span>
                  </div>
                  <h4
                    className={`text-base font-bold ${
                      sepayPaidState.isFull ? 'text-emerald-900' : 'text-amber-900'
                    }`}
                  >
                    {sepayPaidState.isFull
                      ? 'Thanh toán SePay thành công!'
                      : `Đã thu đợt này ${formatMoney(sepayPaidState.paidAmount)}!`}
                  </h4>
                  <p
                    className={`text-xs leading-relaxed ${
                      sepayPaidState.isFull ? 'text-emerald-700' : 'text-amber-800'
                    }`}
                  >
                    {sepayPaidState.isFull
                      ? 'Hóa đơn đã được quyết toán và phiếu sửa chữa đã nghiệm thu tài chính.'
                      : `Số dư còn nợ sau đợt này: ${formatMoney(sepayPaidState.remainingDue)}. Chưa mở khóa xuất xưởng.`}
                  </p>
                </div>
              ) : sepayData ? (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                  {/* Cột trái: Mã VietQR SePay */}
                  <div className="md:col-span-5 bg-slate-50/80 p-4 rounded-2xl border border-outline-variant shadow-2xs text-center flex flex-col justify-center items-center">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs">
                      {sepayData.bankInfo?.qrCodeUrl ? (
                        <Image
                          unoptimized
                          src={sepayData.bankInfo.qrCodeUrl}
                          alt="VietQR SePay"
                          width={224}
                          height={224}
                          className="w-56 max-w-full h-auto mx-auto object-contain rounded-lg"
                        />
                      ) : (
                        <div className="w-56 h-56 bg-slate-100 flex items-center justify-center rounded-lg text-slate-400 mx-auto">
                          <span className="material-symbols-outlined text-[48px]">qr_code_2</span>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2 font-medium">
                      Khách hàng quét mã qua App ngân hàng
                    </p>
                  </div>

                  {/* Cột phải: Thông tin chuyển khoản & Thao tác */}
                  <div className="md:col-span-7 flex flex-col justify-between space-y-3">
                    <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] uppercase font-bold text-on-surface-variant tracking-wider">
                          {activeSepayRemaining > 0 ? 'Thu đợt này (VietQR):' : 'Số tiền mã QR:'}
                        </span>
                        <span className="text-lg font-extrabold text-primary font-mono tabular-nums">
                          {formatMoney(activeSepayPayAmount)}
                        </span>
                      </div>
                      {activeSepayRemaining > 0 && (
                        <div className="flex items-center justify-between text-xs text-amber-800 pt-1 border-t border-primary/10">
                          <span className="font-medium">Số dư còn nợ sau đợt này:</span>
                          <span className="font-mono font-bold tabular-nums">
                            {formatMoney(activeSepayRemaining)}
                          </span>
                        </div>
                      )}
                    </div>
                    {sepayData.bankInfo && (
                      <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant text-left space-y-2 text-xs">
                        <div className="flex items-center justify-between py-1 border-b border-outline-variant">
                          <span className="text-on-surface-variant">Ngân hàng:</span>
                          <span className="font-bold text-on-surface">{sepayData.bankInfo.bankName}</span>
                        </div>

                        <div className="flex items-center justify-between py-1 border-b border-outline-variant">
                          <span className="text-on-surface-variant">Số tài khoản:</span>
                          <div className="flex items-center gap-1.5 font-mono font-bold text-primary">
                            <span>{sepayData.bankInfo.accountNumber}</span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(sepayData.bankInfo!.accountNumber, 'acc')}
                              aria-label="Sao chép số tài khoản"
                              className="w-8 h-8 flex items-center justify-center hover:bg-slate-200/80 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer transition-colors shrink-0"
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

                        <div className="flex items-center justify-between py-1 border-b border-outline-variant">
                          <span className="text-on-surface-variant">Chủ tài khoản:</span>
                          <span className="font-bold text-on-surface uppercase">{sepayData.bankInfo.accountName}</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                          <div>
                            <span className="text-amber-900 font-bold block">Nội dung CK:</span>
                            <span className="text-[10px] text-amber-700">Bắt buộc giữ nguyên nội dung</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-extrabold text-amber-900 text-sm">{sepayData.bankInfo.transferContent}</span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(sepayData.bankInfo!.transferContent, 'memo')}
                              aria-label="Sao chép nội dung chuyển khoản"
                              className="w-8 h-8 flex items-center justify-center hover:bg-amber-100 rounded-lg text-amber-900 cursor-pointer transition-colors shrink-0"
                              title="Sao chép nội dung chuyển khoản"
                            >
                              {copiedField === 'memo' ? (
                                <Icon name="check" className="text-[16px] text-emerald-600" />
                              ) : (
                                <Icon name="content_copy" className="text-[16px]" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Trạng thái tự động */}
                    <div className="flex items-center justify-center gap-2 text-xs text-primary font-medium py-1 animate-pulse">
                      <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                      <span>Hệ thống đang tự động nhận diện thanh toán...</span>
                    </div>

                    {/* Nút Test giả lập (Chỉ hiển thị khi bật cờ môi trường sandbox) */}
                    {process.env.NEXT_PUBLIC_ENABLE_SEPAY_SIMULATE === 'true' && (
                      <button
                        type="button"
                        onClick={handleSimulateSepay}
                        disabled={simulating}
                        className="w-full py-2 bg-white border border-blue-300 text-blue-700 hover:bg-blue-50 text-[11px] font-semibold rounded-lg transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs active:scale-98"
                      >
                        <span className="material-symbols-outlined text-[14px]">science</span>
                        <span>{simulating ? 'Đang xử lý...' : 'Giả lập thanh toán thành công (Test Sandbox)'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">
                      Số tiền thu đợt này <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        data-testid="sepay-amount-input"
                        value={payAmountInput}
                        onChange={(e) => setPayAmountInput(e.target.value)}
                        aria-invalid={isPayAmountInvalid}
                        className={`w-full px-3.5 py-2.5 pr-14 rounded-xl border bg-surface-container-lowest outline-none text-base font-bold font-mono tabular-nums transition-colors ${
                          isPayAmountInvalid
                            ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20'
                        }`}
                      />
                      <span className="absolute right-3.5 top-3 text-xs text-on-surface-variant font-medium">VNĐ</span>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => setPayAmountInput(String(invoice.amountDue))}
                        className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                      >
                        Thu đủ nợ còn lại
                      </button>
                      {invoice.amountDue >= 2000 && (
                        <button
                          type="button"
                          onClick={() => setPayAmountInput(String(Math.round(invoice.amountDue / 2)))}
                          className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                        >
                          50% ({formatMoney(Math.round(invoice.amountDue / 2))})
                        </button>
                      )}
                      {invoice.amountDue > 1000000 && (
                        <button
                          type="button"
                          onClick={() => setPayAmountInput('1000000')}
                          className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                        >
                          1.000.000 đ
                        </button>
                      )}
                    </div>

                    {isPayAmountInvalid && (
                      <div
                        role="alert"
                        className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0" aria-hidden="true">
                          error
                        </span>
                        <span>
                          Số tiền thu đợt này phải lớn hơn 0 và không vượt quá số nợ còn lại ({formatMoney(invoice.amountDue)}).
                        </span>
                      </div>
                    )}

                    {!isPayAmountInvalid && remainingAfterPayment > 0 && (
                      <div
                        data-testid="sepay-partial-payment-summary"
                        className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>Thu đợt này (VietQR):</span>
                          <span className="font-mono tabular-nums">{formatMoney(effectivePayAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between font-bold text-amber-800">
                          <span>Số dư còn nợ sau đợt này:</span>
                          <span className="font-mono tabular-nums">{formatMoney(remainingAfterPayment)}</span>
                        </div>
                        <p className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/80">
                          Hóa đơn sẽ chuyển sang <strong>Đang thanh toán dở dang</strong> và <strong>chưa mở khóa xuất xưởng</strong>.
                        </p>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateSepay}
                    disabled={sepayLoading || isPayAmountInvalid}
                    className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition shadow-sm cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {sepayLoading ? 'progress_activity' : 'qr_code_scanner'}
                    </span>
                    <span>
                      {sepayLoading
                        ? 'Đang tạo phiên...'
                        : remainingAfterPayment > 0 && !isPayAmountInvalid
                          ? `Tạo mã VietQR (${formatMoney(effectivePayAmount)})`
                          : 'Tạo mã SePay VietQR'}
                    </span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
                {sepayData && !sepayPaidState ? (
                  <button
                    type="button"
                    onClick={() => setSepayData(null)}
                    className="px-3.5 py-2 rounded-xl border border-primary/30 text-xs font-semibold text-primary hover:bg-primary/5 transition-colors cursor-pointer"
                  >
                    Đổi số tiền
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            /* TAB 1: MANUAL CASH */
            <form onSubmit={handleManualSubmit} noValidate className="space-y-4">
              {tab === 'CASH' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">
                      Số tiền thu đợt này <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        data-testid="payment-amount-input"
                        value={payAmountInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPayAmountInput(val);
                          const parsed = parseVndMoneyInput(val);
                          if (parsed !== null && parsed > 0) {
                            setTenderedInput(String(Math.round(parsed)));
                          }
                        }}
                        aria-invalid={isPayAmountInvalid}
                        className={`w-full px-3.5 py-2.5 pr-14 rounded-xl border bg-surface-container-lowest outline-none text-base font-bold font-mono tabular-nums transition-colors ${
                          isPayAmountInvalid
                            ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20'
                        }`}
                      />
                      <span className="absolute right-3.5 top-3 text-xs text-on-surface-variant font-medium">VNĐ</span>
                    </div>
                    {isPayAmountInvalid && (
                      <div
                        role="alert"
                        className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0" aria-hidden="true">
                          error
                        </span>
                        <span>
                          Số tiền thu đợt này phải lớn hơn 0 và không vượt quá số nợ còn lại ({formatMoney(invoice.amountDue)}).
                        </span>
                      </div>
                    )}
                    {!isPayAmountInvalid && remainingAfterPayment > 0 && (
                      <div
                        data-testid="partial-payment-summary"
                        className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>Thu đợt này:</span>
                          <span className="font-mono tabular-nums">{formatMoney(effectivePayAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between font-bold text-amber-800">
                          <span>Số dư còn nợ sau đợt này:</span>
                          <span className="font-mono tabular-nums">{formatMoney(remainingAfterPayment)}</span>
                        </div>
                        <p className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/80">
                          Hóa đơn sẽ chuyển sang <strong>Đang thanh toán dở dang</strong> và <strong>chưa mở khóa xuất xưởng</strong>.
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-on-surface mb-1">
                      Số tiền khách đưa <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={tenderedInput}
                        onChange={(e) => setTenderedInput(e.target.value)}
                        aria-invalid={isCashInsufficient}
                        className={`w-full px-3.5 py-2.5 pr-14 rounded-xl border bg-surface-container-lowest outline-none text-base font-bold font-mono tabular-nums transition-colors ${
                          isCashInsufficient
                            ? 'border-rose-500 bg-rose-50/40 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20'
                            : 'border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20'
                        }`}
                      />
                      <span className="absolute right-3.5 top-3 text-xs text-on-surface-variant font-medium">VNĐ</span>
                    </div>

                    {isCashInsufficient && (
                      <div
                        role="alert"
                        className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[16px] text-rose-600 shrink-0" aria-hidden="true">
                          error
                        </span>
                        <span>Số tiền khách đưa không được nhỏ hơn số tiền cần thanh toán!</span>
                      </div>
                    )}

                    {/* Quick presets */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPayAmountInput(String(invoice.amountDue));
                          setTenderedInput(String(invoice.amountDue));
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                      >
                        Thu đủ nợ còn lại
                      </button>
                      <button
                        type="button"
                        onClick={() => setTenderedInput(String(effectivePayAmount || invoice.amountDue))}
                        className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                      >
                        Đúng số tiền
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const base = effectivePayAmount || invoice.amountDue;
                          setTenderedInput(String(Math.ceil(base / 100000) * 100000));
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                      >
                        Tròn 100k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const base = effectivePayAmount || invoice.amountDue;
                          setTenderedInput(String(Math.ceil(base / 500000) * 500000));
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-medium transition-colors cursor-pointer"
                      >
                        Tròn 500k
                      </button>
                    </div>
                  </div>

                  {/* Change calculation */}
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                      Tiền thối lại cho khách:
                    </span>
                    <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                      {formatMoney(changeAmount)}
                    </span>
                  </div>
                </>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-outline-variant">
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
                  disabled={submitting || isPayAmountInvalid || isCashInsufficient}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-emerald-600"
                >
                  {submitting ? (
                    <>
                      <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      <span>Xác nhận đã thu tiền</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

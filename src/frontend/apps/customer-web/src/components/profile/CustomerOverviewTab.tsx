'use client';

import React, { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchMyTrackingOrders } from '@/store/slices/trackingSlice';
import { fetchAppointments } from '@/store/slices/appointmentSlice';
import { fetchMyInvoices } from '@/store/slices/invoiceSlice';

export type CustomerTabKey =
  | 'overview'
  | 'profile'
  | 'vehicles'
  | 'appointments'
  | 'tracking'
  | 'invoices'
  | 'history'
  | 'warranty';

interface CustomerOverviewTabProps {
  onSelectTab: (tab: CustomerTabKey) => void;
}

const APT_STATUS_UI: Record<string, { label: string; className: string }> = {
  REQUESTED: {
    label: 'Chờ xác nhận',
    className: 'bg-status-info-soft text-status-info',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    className: 'bg-status-success-soft text-status-success',
  },
  RESCHEDULED: {
    label: 'Đã dời lịch',
    className: 'bg-status-warning-soft text-status-warning',
  },
  ARRIVED: {
    label: 'Đã tiếp nhận',
    className: 'bg-accent-soft text-accent',
  },
};

export default function CustomerOverviewTab({ onSelectTab }: CustomerOverviewTabProps) {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { vehicles } = useAppSelector((state) => state.vehicles);
  const { orders } = useAppSelector((state) => state.tracking);
  const {
    appointments,
    loading: appointmentsLoading,
    error: appointmentsError,
  } = useAppSelector((state) => state.appointments);
  const {
    invoices,
    summary: invoiceSummary,
    loading: invoicesLoading,
    error: invoicesError,
  } = useAppSelector((state) => state.invoices);

  const appointmentsInitRef = React.useRef(false);
  useEffect(() => {
    dispatch(fetchMyTrackingOrders());
    dispatch(fetchMyInvoices({}));
    if (!appointmentsInitRef.current && appointments.length === 0) {
      appointmentsInitRef.current = true;
      dispatch(fetchAppointments(user?.id ? { customer_id: user.id } : {}));
    }
  }, [dispatch, user?.id, appointments.length]);

  const activeVehicles = vehicles.filter((v) => v.isActive !== false).length;
  const activeOrder = orders.length > 0 ? orders[0] : null;

  const upcomingAppointments = useMemo(() => {
    const todayStr = new Date().toISOString().substring(0, 10);
    return appointments
      .filter((apt) => {
        if (!['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED'].includes(apt.status)) {
          return false;
        }
        const dateStr =
          typeof apt.scheduled_date === 'string'
            ? apt.scheduled_date.substring(0, 10)
            : new Date(apt.scheduled_date).toISOString().substring(0, 10);
        return dateStr >= todayStr;
      })
      .slice(0, 3);
  }, [appointments]);

  const visibleInvoices = useMemo(
    () => invoices.filter((inv) => inv.status !== 'DRAFT'),
    [invoices]
  );
  const latestUnpaidInvoice = useMemo(
    () => visibleInvoices.find((inv) => inv.status === 'ISSUED'),
    [visibleInvoices]
  );

  const formatVnd = (amount: number) => `${(Number(amount) || 0).toLocaleString('vi-VN')} ₫`;

  const handleTriggerQuickBooking = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('csc:open-booking-modal'));
    } else {
      onSelectTab('appointments');
    }
  };

  const handleOpenInvoicePayment = (invoiceId?: number) => {
    onSelectTab('invoices');
    if (invoiceId && typeof window !== 'undefined') {
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('csc:view-invoice', { detail: { invoiceId } })
        );
      }, 120);
    }
  };

  return (
    <div className="space-y-5">
      {/* Welcome Banner */}
      <div className="hero-banner-surface text-white rounded-2xl p-6 sm:p-7 overflow-hidden relative animate-fadeIn">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="material-symbols-outlined text-lg text-white/90"
                aria-hidden="true"
              >
                waving_hand
              </span>
              <p className="text-xs sm:text-sm font-medium text-white/85">Chào mừng trở lại</p>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] mb-1.5">
              {user?.fullName || 'Khách hàng'}
            </h1>
            <p className="text-sm text-white/80 max-w-xl leading-relaxed">
              Cổng thông tin khách hàng AutoCare Pro. Quản lý phương tiện, đặt lịch hẹn trực tuyến,
              theo dõi tiến độ sửa chữa và thanh toán hóa đơn SePay minh bạch.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTriggerQuickBooking}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-accent font-bold text-xs sm:text-sm shadow-sm hover:bg-white/95 active:scale-[0.98] transition-all shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add_circle
            </span>
            <span>Đặt lịch dịch vụ</span>
          </button>
        </div>
      </div>

      {/* Active Work Order Banner */}
      {activeOrder && (
        <div
          style={{ animationDelay: '60ms' }}
          className="bg-surface-elevated border border-accent/30 rounded-2xl p-5 animate-fadeIn"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-accent text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">
                  build
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md border border-hairline-strong bg-surface-elevated text-ink-primary font-mono tabular-nums font-bold text-xs uppercase tracking-wider">
                    {activeOrder.vehicle.licensePlate}
                  </span>
                  <span className="text-xs font-semibold text-accent font-mono tabular-nums">
                    Đang thực hiện ({activeOrder.progressPercent}%)
                  </span>
                </div>
                <p className="text-sm font-semibold text-ink-primary mt-1.5">
                  {activeOrder.vehicle.make} {activeOrder.vehicle.model} · Giai đoạn:{' '}
                  {activeOrder.steps[activeOrder.currentStep - 1]?.title}
                </p>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Cố vấn phụ trách:{' '}
                  <strong className="font-semibold text-ink-primary">
                    {activeOrder.advisor.fullName}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('tracking')}
              className="group/cta inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-hover active:scale-[0.97] text-white rounded-xl text-xs sm:text-sm font-semibold transition-[background-color,transform] duration-150 ease-out shrink-0 cursor-pointer"
            >
              <span>Theo dõi trực tiếp</span>
              <span
                className="material-symbols-outlined text-base transition-transform duration-150 ease-[cubic-bezier(0.165,0.84,0.44,1)] group-hover/cta:translate-x-0.5"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 4-Column Quick Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 animate-fadeIn">
        <button
          type="button"
          onClick={() => onSelectTab('vehicles')}
          className="group text-left bg-surface-elevated rounded-2xl border border-hairline hover:border-accent/40 p-4 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-soft flex items-center justify-center text-accent shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                directions_car
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-secondary">Xe đang sở hữu</p>
              <p className="text-xl font-bold text-ink-primary font-mono tabular-nums mt-0.5">
                {activeVehicles}
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('tracking')}
          className="group text-left bg-surface-elevated rounded-2xl border border-hairline hover:border-accent/40 p-4 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-status-success-soft flex items-center justify-center text-status-success shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                car_repair
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-secondary">Xe tại xưởng</p>
              <p className="text-xl font-bold text-ink-primary font-mono tabular-nums mt-0.5">
                {orders.length}
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('appointments')}
          className="group text-left bg-surface-elevated rounded-2xl border border-hairline hover:border-accent/40 p-4 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-status-info-soft flex items-center justify-center text-status-info shrink-0 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                event_upcoming
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-secondary">Lịch hẹn sắp tới</p>
              <p className="text-xl font-bold text-ink-primary font-mono tabular-nums mt-0.5">
                {upcomingAppointments.length}
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('invoices')}
          className="group text-left bg-surface-elevated rounded-2xl border border-hairline hover:border-accent/40 p-4 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                invoiceSummary.pendingCount > 0
                  ? 'bg-status-warning-soft text-status-warning'
                  : 'bg-bronze-soft text-bronze-ink'
              }`}
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                receipt_long
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-ink-secondary">Chờ thanh toán</p>
              <p className="text-xl font-bold text-ink-primary font-mono tabular-nums mt-0.5">
                {invoiceSummary.pendingCount}
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* Asymmetrical Bento Grid: Lịch hẹn (7 cols) + Hóa đơn (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 animate-fadeIn">
        {/* BENTO CARD 1: LỊCH HẸN DỊCH VỤ */}
        <section
          aria-label="Lịch hẹn dịch vụ"
          className="lg:col-span-7 bg-surface-elevated rounded-2xl border border-hairline p-5 sm:p-6 flex flex-col justify-start gap-4"
        >
          <div className="flex items-center justify-between gap-3 border-b border-hairline pb-3.5 min-h-[58px]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">
                  calendar_month
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-ink-primary tracking-tight truncate">
                  Lịch hẹn dịch vụ
                </h2>
                <p className="text-xs text-ink-secondary truncate">
                  Lịch tiếp nhận bảo dưỡng &amp; sửa chữa sắp tới
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTriggerQuickBooking}
                className="px-3 py-1.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                + Đặt lịch
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('appointments')}
                className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-muted text-ink-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Xem lịch
              </button>
            </div>
          </div>

          {appointmentsLoading && appointments.length === 0 ? (
            <div className="space-y-2.5 animate-pulse">
              <div className="h-16 rounded-xl bg-surface-subtle" />
              <div className="h-16 rounded-xl bg-surface-subtle" />
            </div>
          ) : appointmentsError && appointments.length === 0 ? (
            <div
              role="alert"
              className="p-4 rounded-xl bg-status-danger-soft/50 border border-status-danger/20 flex items-center justify-between gap-3"
            >
              <span className="text-xs font-medium text-status-danger">{appointmentsError}</span>
              <button
                type="button"
                onClick={() => dispatch(fetchAppointments(user?.id ? { customer_id: user.id } : {}))}
                className="px-3 py-1.5 rounded-lg bg-status-danger text-white text-xs font-semibold cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          ) : upcomingAppointments.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-surface-subtle/70 border border-dashed border-hairline-strong text-center space-y-2">
              <span
                className="material-symbols-outlined text-3xl text-ink-muted"
                aria-hidden="true"
              >
                event_available
              </span>
              <p className="text-sm font-semibold text-ink-primary">
                Chưa có lịch hẹn sắp tới
              </p>
              <p className="text-xs text-ink-secondary max-w-sm mx-auto">
                Đặt lịch trước giúp bạn chủ động chọn khung giờ và được ưu tiên khoang tiếp nhận ngay khi tới xưởng.
              </p>
              <button
                type="button"
                onClick={handleTriggerQuickBooking}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span>Đặt lịch hẹn mới</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingAppointments.map((apt) => {
                const rawDateStr =
                  typeof apt.scheduled_date === 'string'
                    ? apt.scheduled_date.substring(0, 10)
                    : new Date(apt.scheduled_date).toISOString().substring(0, 10);
                const [, mm, dd] = rawDateStr.split('-');
                const statusInfo = APT_STATUS_UI[apt.status] || {
                  label: apt.status,
                  className: 'bg-surface-subtle text-ink-secondary',
                };
                const serviceLabel =
                  apt.is_warranty
                    ? 'Tiếp nhận bảo hành chính hãng'
                    : apt.services && apt.services.length > 0
                      ? apt.services.map((s) => s.name).join(', ')
                      : apt.notes || 'Kiểm tra & bảo dưỡng định kỳ';

                return (
                  <button
                    key={apt.id}
                    type="button"
                    onClick={() => onSelectTab('appointments')}
                    className="w-full text-left p-3.5 rounded-xl bg-surface-subtle/60 hover:bg-surface-subtle border border-hairline transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-surface-elevated border border-hairline flex flex-col items-center justify-center shrink-0">
                        <span className="text-sm font-extrabold text-accent font-mono tabular-nums leading-none">
                          {dd}/{mm}
                        </span>
                        <span className="text-[10px] font-semibold text-ink-muted font-mono tabular-nums mt-1">
                          {apt.scheduled_time_str || apt.scheduled_time}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-surface-elevated border border-hairline font-mono tabular-nums text-xs font-bold text-ink-primary">
                            {apt.vehicle?.license_plate || 'Phương tiện'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                        </div>
                        <p className="text-xs text-ink-secondary truncate mt-1">
                          {serviceLabel}
                        </p>
                      </div>
                    </div>
                    <span
                      className="material-symbols-outlined text-base text-ink-muted shrink-0"
                      aria-hidden="true"
                    >
                      chevron_right
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* BENTO CARD 2: HÓA ĐƠN */}
        <section
          aria-label="Hóa đơn dịch vụ"
          className="lg:col-span-5 bg-surface-elevated rounded-2xl border border-hairline p-5 sm:p-6 flex flex-col justify-start gap-4"
        >
          <div className="flex items-center justify-between gap-3 border-b border-hairline pb-3.5 min-h-[58px]">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  invoiceSummary.pendingCount > 0
                    ? 'bg-status-warning-soft text-status-warning'
                    : 'bg-status-success-soft text-status-success'
                }`}
              >
                <span className="material-symbols-outlined text-xl" aria-hidden="true">
                  payments
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-ink-primary tracking-tight truncate">
                  Hóa đơn
                </h2>
                <p className="text-xs text-ink-secondary truncate">
                  VietQR &amp; lịch sử chi tiêu
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('invoices')}
              className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-muted text-ink-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Tất cả
            </button>
          </div>

          {invoicesLoading && visibleInvoices.length === 0 ? (
            <div className="space-y-2.5 animate-pulse">
              <div className="h-20 rounded-xl bg-surface-subtle" />
              <div className="h-14 rounded-xl bg-surface-subtle" />
            </div>
          ) : invoicesError && visibleInvoices.length === 0 ? (
            <div
              role="alert"
              className="p-4 rounded-xl bg-status-danger-soft/50 border border-status-danger/20 flex items-center justify-between gap-3"
            >
              <span className="text-xs font-medium text-status-danger">{invoicesError}</span>
              <button
                type="button"
                onClick={() => dispatch(fetchMyInvoices({}))}
                className="px-3 py-1.5 rounded-lg bg-status-danger text-white text-xs font-semibold cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          ) : visibleInvoices.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-surface-subtle/70 border border-dashed border-hairline-strong text-center space-y-2">
              <span
                className="material-symbols-outlined text-3xl text-ink-muted"
                aria-hidden="true"
              >
                receipt_long
              </span>
              <p className="text-sm font-semibold text-ink-primary">
                Chưa phát sinh hóa đơn
              </p>
              <p className="text-xs text-ink-secondary">
                Hóa đơn điện tử và mã thanh toán VietQR sẽ hiển thị tại đây ngay khi xe hoàn tất nghiệm thu.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {invoiceSummary.pendingCount > 0 ? (
                <div className="p-4 rounded-xl bg-status-warning-soft/70 border border-status-warning/25 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-status-warning">
                      Cần thanh toán ({invoiceSummary.pendingCount} hóa đơn)
                    </span>
                    <span className="text-base font-extrabold text-ink-primary font-mono tabular-nums">
                      {formatVnd(invoiceSummary.pendingAmount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenInvoicePayment(latestUnpaidInvoice?.id)}
                    className="w-full py-2 px-3 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      qr_code_2
                    </span>
                    <span>Thanh toán VietQR ngay</span>
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-surface-subtle/70 border border-hairline flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-ink-secondary">Tổng chi tiêu dịch vụ</p>
                    <p className="text-base font-extrabold text-ink-primary font-mono tabular-nums mt-0.5">
                      {formatVnd(invoiceSummary.totalSpent)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-status-success-soft text-status-success text-[11px] font-semibold">
                    Đã tất toán
                  </span>
                </div>
              )}

              <div className="space-y-2">
                {visibleInvoices.slice(0, 2).map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => handleOpenInvoicePayment(inv.id)}
                    className="w-full text-left p-3 rounded-xl bg-surface-subtle/50 hover:bg-surface-subtle border border-hairline transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold font-mono text-ink-primary">
                          {inv.invoiceNumber}
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted">
                          • {inv.vehicle?.licensePlate}
                        </span>
                      </div>
                      <p className="text-[11px] text-ink-secondary truncate mt-0.5">
                        {inv.primaryServiceDescription || 'Dịch vụ sửa chữa & bảo dưỡng'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-xs font-bold font-mono tabular-nums text-ink-primary">
                        {formatVnd(inv.totalAmount)}
                      </span>
                      <span
                        className={`text-[10px] font-semibold ${
                          inv.status === 'PAID'
                            ? 'text-status-success'
                            : inv.status === 'ISSUED'
                              ? 'text-status-warning'
                              : 'text-ink-muted'
                        }`}
                      >
                        {inv.status === 'PAID'
                          ? 'Đã thanh toán'
                          : inv.status === 'ISSUED'
                            ? 'Chờ thanh toán'
                            : 'Đã hủy'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

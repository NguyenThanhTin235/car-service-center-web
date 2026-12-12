'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchBillingQueue, setTab, setSearch, setPage } from '@/store/slices/billingSlice';
import InvoiceStatusBadge from '@/components/billing/InvoiceStatusBadge';
import { InvoiceDetail, getInvoiceById } from '@/lib/api/invoice.api';
import TablePagination from '@/components/shared/TablePagination';
import { formatVND } from '@/lib/utils/formatters';
import toast from 'react-hot-toast';

const CreateInvoiceDraftModal = dynamic(
  () => import('@/components/billing/CreateInvoiceDraftModal'),
  { ssr: false }
);
const PaymentModal = dynamic(
  () => import('@/components/billing/PaymentModal'),
  { ssr: false }
);

export default function BillingQueuePage() {
  const dispatch = useAppDispatch();
  const { tab, search, page, summary, records, pagination, loading, error } = useAppSelector(
    (state) => state.billing
  );

  const [searchInput, setSearchInput] = useState<string>(search);
  const [pageSize, setPageSize] = useState<number>(10);
  const [selectedWoId, setSelectedWoId] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);

  // Tìm kiếm tự động khi nhập (Debounce 300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== search) {
        dispatch(setSearch(searchInput.trim()));
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, dispatch, search]);

  useEffect(() => {
    dispatch(fetchBillingQueue({ tab, search, page, limit: pageSize }));
  }, [dispatch, tab, search, page, pageSize]);

  const handleSearchSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      dispatch(setSearch(searchInput.trim()));
    },
    [dispatch, searchInput]
  );

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const handleOpenPayment = useCallback(async (invoiceId: number) => {
    try {
      const inv = await getInvoiceById(invoiceId);
      setSelectedInvoice(inv);
      setIsPaymentModalOpen(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      toast.error('Không thể mở thông tin thanh toán: ' + msg);
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* 1. Asymmetrical 12-Col Bento Summary (5 + 7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Hero Card: Đã thu hôm nay (5 cols) */}
        <button
          type="button"
          aria-pressed={tab === 'PAID'}
          onClick={() => dispatch(setTab('PAID'))}
          className={`text-left lg:col-span-5 cursor-pointer rounded-2xl saas-hero-gradient text-white p-5 flex flex-col justify-between transition-all ${
            tab === 'PAID' ? 'ring-2 ring-blue-300 ring-offset-2' : 'hover:brightness-105'
          }`}
        >
          <div className="flex items-start justify-between gap-4 w-full">
            <div>
              <span className="text-xs font-semibold text-white">Doanh thu đã thu hôm nay</span>
              <div className="text-2xl sm:text-3xl font-mono font-extrabold tabular-nums tracking-tight mt-1 text-white">
                {formatVND(summary.paidTodayRevenue)}
              </div>
            </div>

            {/* Pure SVG Decorative Credit Card Motif (No DOM Nested Card / No Clipping) */}
            <svg
              width="96"
              height="60"
              viewBox="0 0 96 60"
              fill="none"
              aria-hidden="true"
              className="hidden sm:block shrink-0"
            >
              <rect
                x="2"
                y="2"
                width="92"
                height="56"
                rx="10"
                fill="rgba(255,255,255,0.14)"
                stroke="rgba(255,255,255,0.3)"
                strokeWidth="1.5"
              />
              <rect x="12" y="12" width="18" height="12" rx="3" fill="#fcd34d" />
              <circle cx="74" cy="18" r="5" fill="rgba(255,255,255,0.35)" />
              <circle cx="80" cy="18" r="5" fill="rgba(255,255,255,0.65)" />
              <rect x="12" y="38" width="48" height="6" rx="3" fill="rgba(255,255,255,0.75)" />
            </svg>
          </div>

          <div className="mt-5 pt-3.5 border-t border-white/20 flex items-center justify-between text-xs w-full">
            <span className="text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-300" />
              <strong className="font-mono text-white">{summary.paidTodayCount}</strong> hóa đơn đã quyết toán
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white font-semibold">
              Hoàn tất thu
            </span>
          </div>
        </button>

        {/* 3 Status Filter Tiles (7 cols) */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Tile 1: Chờ lập hóa đơn */}
          <button
            type="button"
            aria-pressed={tab === 'PENDING'}
            onClick={() => dispatch(setTab('PENDING'))}
            className={`text-left cursor-pointer rounded-2xl border p-4 transition-all flex flex-col justify-between ${
              tab === 'PENDING'
                ? 'bg-amber-50/90 border-amber-400 shadow-xs'
                : 'bg-white border-slate-200/80 hover:border-amber-200'
            }`}
          >
            <div className="flex items-start justify-between w-full">
              <div>
                <span className="text-xs font-semibold text-slate-600">Chờ lập hóa đơn</span>
                <div className="text-2xl font-mono font-extrabold tabular-nums text-slate-900 mt-1.5">
                  {summary.pendingCount}
                </div>
              </div>
              <span className="material-symbols-outlined text-[22px] text-amber-700">
                assignment_turned_in
              </span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 w-full">
              <span>Đã xong KCS 100%</span>
              {summary.pendingCount > 0 ? (
                <span className="text-amber-800 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  Cần lập hóa đơn
                </span>
              ) : (
                <span className="text-slate-600 font-medium">Trống</span>
              )}
            </div>
          </button>

          {/* Tile 2: Hóa đơn nháp */}
          <button
            type="button"
            aria-pressed={tab === 'DRAFT'}
            onClick={() => dispatch(setTab('DRAFT'))}
            className={`text-left cursor-pointer rounded-2xl border p-4 transition-all flex flex-col justify-between ${
              tab === 'DRAFT'
                ? 'bg-blue-50/90 border-[#0866ff] shadow-xs'
                : 'bg-white border-slate-200/80 hover:border-blue-200'
            }`}
          >
            <div className="flex items-start justify-between w-full">
              <div>
                <span className="text-xs font-semibold text-slate-600">Bản nháp</span>
                <div className="text-2xl font-mono font-extrabold tabular-nums text-slate-900 mt-1.5">
                  {summary.draftCount}
                </div>
              </div>
              <span className="material-symbols-outlined text-[22px] text-[#0866ff]">
                edit_document
              </span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 w-full">
              <span>Kiểm tra chiết khấu</span>
              <span className="text-[#0050cd] font-semibold">Chờ phát hành</span>
            </div>
          </button>

          {/* Tile 3: Chờ thanh toán */}
          <button
            type="button"
            aria-pressed={tab === 'ISSUED'}
            onClick={() => dispatch(setTab('ISSUED'))}
            className={`text-left cursor-pointer rounded-2xl border p-4 transition-all flex flex-col justify-between ${
              tab === 'ISSUED'
                ? 'bg-indigo-50/90 border-indigo-400 shadow-xs'
                : 'bg-white border-slate-200/80 hover:border-indigo-200'
            }`}
          >
            <div className="flex items-start justify-between w-full">
              <div>
                <span className="text-xs font-semibold text-slate-600">Chờ thanh toán</span>
                <div className="text-2xl font-mono font-extrabold tabular-nums text-slate-900 mt-1.5">
                  {summary.issuedCount}
                </div>
              </div>
              <span className="material-symbols-outlined text-[22px] text-indigo-700">
                pending_actions
              </span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 w-full">
              <span>Đã gửi hóa đơn cho khách</span>
              <span className="text-indigo-700 font-semibold">Chờ thu tiền</span>
            </div>
          </button>
        </div>
      </div>

      {/* 3. Search & Tabs Toolbar + High-Density Table */}
      <div className="saas-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Unboxed Tab Buttons (No Nested Card Wrapper) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => dispatch(setTab('PENDING'))}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                tab === 'PENDING'
                  ? 'bg-[#0866ff] text-white font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>Chờ lập HĐ</span>
              {summary.pendingCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-xs font-mono font-bold ${
                    tab === 'PENDING' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {summary.pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => dispatch(setTab('DRAFT'))}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                tab === 'DRAFT'
                  ? 'bg-[#0866ff] text-white font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>Bản nháp</span>
              {summary.draftCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-xs font-mono font-bold ${
                    tab === 'DRAFT' ? 'bg-white/20 text-white' : 'bg-blue-100 text-[#0050cd]'
                  }`}
                >
                  {summary.draftCount}
                </span>
              )}
            </button>

            <button
              onClick={() => dispatch(setTab('ISSUED'))}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                tab === 'ISSUED'
                  ? 'bg-[#0866ff] text-white font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>Chờ thanh toán</span>
              {summary.issuedCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-xs font-mono font-bold ${
                    tab === 'ISSUED' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                  }`}
                >
                  {summary.issuedCount}
                </span>
              )}
            </button>

            <button
              onClick={() => dispatch(setTab('PAID'))}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === 'PAID'
                  ? 'bg-[#0866ff] text-white font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              Đã thanh toán
            </button>

            <button
              onClick={() => dispatch(setTab('ALL'))}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                tab === 'ALL'
                  ? 'bg-[#0866ff] text-white font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              Tất cả
            </button>
          </div>

          {/* Search Box & Refresh Action */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row sm:items-center gap-2 max-w-md w-full lg:w-auto flex-1">
              <div className="flex-1 flex items-center gap-2 px-3 rounded-xl border border-slate-200/80 bg-slate-50/80 focus-within:bg-white focus-within:border-[#0866ff] h-10 sm:h-9 transition-all w-full sm:min-w-[220px]">
                <span className="material-symbols-outlined text-[18px] text-slate-500 shrink-0">
                  search
                </span>
                <input
                  type="text"
                  aria-label="Tìm biển số, mã phiếu WO, tên khách hàng"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm biển số, mã phiếu WO, tên khách hàng..."
                  className="flex-1 min-w-0 bg-transparent outline-none text-xs text-slate-800 placeholder:text-slate-500"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Xóa ô tìm kiếm"
                    onClick={() => {
                      setSearchInput('');
                      dispatch(setSearch(''));
                    }}
                    className="flex items-center text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
                    title="Xóa tìm kiếm"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0866ff] hover:bg-[#0050cd] text-white rounded-xl text-xs font-semibold transition-colors shrink-0 h-10 sm:h-9 flex items-center justify-center cursor-pointer shadow-xs"
              >
                Tìm kiếm
              </button>
            </form>
            <button
              onClick={() => dispatch(fetchBillingQueue({ tab, search, page }))}
              className="h-10 sm:h-9 w-full sm:w-auto justify-center px-3.5 bg-white border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/40 text-slate-700 hover:text-[#0866ff] rounded-xl shadow-2xs text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
              title="Làm mới bảng"
              type="button"
            >
              <span className={`material-symbols-outlined text-[17px] ${loading ? 'animate-spin text-[#0866ff]' : ''}`}>
                sync
              </span>
              <span>Làm mới dữ liệu</span>
            </button>
          </div>
        </div>

        {/* 4. Desktop & Tablet Table view (Flush inside .saas-card - No Nested Card Border) */}
        <div className="hidden md:block overflow-x-auto max-h-[60vh] overflow-y-auto bg-white">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 font-bold text-xs uppercase tracking-wider border-b border-slate-200/80">
              {tab === 'PENDING' ? (
                <tr>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Mã phiếu WO</th>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Biển số &amp; Xe</th>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Khách hàng</th>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Cố vấn dịch vụ</th>
                  <th className="py-3.5 px-3.5 lg:px-4 text-right whitespace-nowrap">
                    Tạm tính
                  </th>
                  <th className="py-3.5 px-3.5 lg:px-4 text-center whitespace-nowrap">
                    Thao tác
                  </th>
                </tr>
              ) : (
                <tr>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Mã hóa đơn</th>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Mã WO &amp; Biển số</th>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Khách hàng</th>
                  <th className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3.5 px-3.5 lg:px-4 text-right whitespace-nowrap">
                    Tổng tiền
                  </th>
                  <th className="py-3.5 px-3.5 lg:px-4 text-right whitespace-nowrap">
                    Còn phải trả
                  </th>
                  <th className="py-3.5 px-3.5 lg:px-4 text-center whitespace-nowrap">
                    Thao tác
                  </th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="py-3.5 px-4"><div className="h-4 w-24 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-24 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-32 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-5 w-24 bg-slate-100 rounded-full" /></td>
                    <td className="py-3.5 px-4 text-right"><div className="h-4 w-20 bg-slate-200 rounded ml-auto" /></td>
                    {tab !== 'PENDING' && (
                      <td className="py-3.5 px-4 text-right"><div className="h-4 w-20 bg-slate-100 rounded ml-auto" /></td>
                    )}
                    <td className="py-3.5 px-4 text-center"><div className="h-8 w-24 bg-slate-200 rounded-xl mx-auto" /></td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center">
                    <div className="inline-flex flex-col items-center gap-2.5 text-rose-700 bg-rose-50/70 border border-rose-200 rounded-2xl px-6 py-5">
                      <span className="material-symbols-outlined text-[28px] text-rose-600">error</span>
                      <span className="text-xs font-semibold">Không thể tải hàng chờ thu ngân: {error}</span>
                      <button
                        type="button"
                        onClick={() => dispatch(fetchBillingQueue({ tab, search, page, limit: pageSize }))}
                        className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]">refresh</span>
                        <span>Thử lại</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-600">
                    <span className="material-symbols-outlined text-[40px] text-slate-400 block mb-1 mx-auto">
                      inbox
                    </span>
                    <p className="text-xs">
                      {search ? `Không có dữ liệu khớp với "${search}".` : 'Không có dữ liệu phù hợp trong mục này.'}
                    </p>
                    {search && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput('');
                          dispatch(setSearch(''));
                        }}
                        className="mt-2 text-xs font-bold text-[#0866ff] hover:underline cursor-pointer"
                      >
                        Xóa tìm kiếm
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                records.map((rec, index) => {
                  const isWorkOrder =
                    rec.type === 'WORK_ORDER' || (!rec.invoiceNumber && Boolean(rec.workOrderId));
                  const rowKey = isWorkOrder
                    ? `wo-${rec.workOrderId ?? rec.id ?? index}`
                    : `inv-${rec.id ?? rec.invoiceNumber ?? index}`;

                  if (isWorkOrder) {
                    return (
                      <tr key={rowKey} className="hover:bg-blue-50/25 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#0050cd]">{rec.woNumber}</span>
                          <div className="text-xs font-mono text-slate-600 whitespace-nowrap">
                            {formatDate(rec.updatedAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold tracking-wider uppercase whitespace-nowrap">
                            {rec.vehicle?.licensePlate || (rec.vehicle as { license_plate?: string })?.license_plate || '-'}
                          </span>
                          <div className="text-xs text-slate-600 mt-1">
                            {rec.vehicle?.make} {rec.vehicle?.model} ({rec.vehicle?.year})
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">
                            {rec.customer?.fullName || (rec.customer as { full_name?: string })?.full_name || '-'}
                          </div>
                          <div className="text-xs text-slate-600 font-mono">
                            {rec.customer?.phone || '-'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 text-xs font-medium">
                          {rec.advisor?.fullName || (rec.advisor as { full_name?: string })?.full_name || '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatVND(rec.estimatedTotal ?? 0)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => {
                              setSelectedWoId(rec.workOrderId!);
                              setIsCreateModalOpen(true);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#0866ff] to-[#0050cd] text-white text-xs font-semibold hover:brightness-110 transition-all shadow-xs inline-flex items-center gap-1.5 whitespace-nowrap mx-auto cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">receipt</span>
                            <span>Lập hóa đơn</span>
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  // Hóa đơn
                  return (
                    <tr key={rowKey} className="hover:bg-blue-50/25 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/staff/billing/${rec.id}`}
                          className="font-mono font-bold text-[#0050cd] hover:underline whitespace-nowrap"
                        >
                          {rec.invoiceNumber}
                        </Link>
                        <div className="text-xs font-mono text-slate-600 whitespace-nowrap">
                          {formatDate(rec.issuedAt || rec.createdAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3.5 lg:px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold tracking-wider uppercase whitespace-nowrap">
                          {rec.vehicle?.licensePlate || (rec.vehicle as { license_plate?: string } | undefined)?.license_plate || '-'}
                        </span>
                        <div className="text-xs text-slate-600 font-mono mt-1">{rec.woNumber}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">
                          {rec.customer?.fullName || (rec.customer as { full_name?: string } | undefined)?.full_name || '-'}
                        </div>
                        <div className="text-xs text-slate-600 font-mono">
                          {rec.customer?.phone || '-'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <InvoiceStatusBadge status={(rec.status || 'DRAFT') as 'DRAFT' | 'ISSUED' | 'PAID' | 'CANCELLED'} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {(rec.totalAmount ?? 0) === 0 ? (
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-purple-100 text-purple-800 border border-purple-200">
                              Bảo hành 0đ
                            </span>
                            <span>{formatVND(0)}</span>
                          </div>
                        ) : (
                          formatVND(rec.totalAmount ?? 0)
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                        {rec.amountDue && rec.amountDue > 0 ? (
                          <span className="text-amber-700">{formatVND(rec.amountDue)}</span>
                        ) : (
                          <span className="text-emerald-700">{formatVND(0)}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                          {(rec.status === 'ISSUED' || rec.status === 'PARTIALLY_PAID') && (
                            <button
                              onClick={() => handleOpenPayment(rec.id!)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[15px]">payments</span>
                              <span>{rec.status === 'PARTIALLY_PAID' ? 'Thu tiền tiếp' : 'Thu tiền'}</span>
                            </button>
                          )}

                          <Link
                            href={`/staff/billing/${rec.id}`}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-slate-700 hover:text-[#0866ff] text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <span>Chi tiết</span>
                            <span className="material-symbols-outlined text-[15px]">
                              chevron_right
                            </span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. Mobile Card List (< md) */}
        <div className="md:hidden divide-y divide-slate-200/70 bg-white">
          {loading ? (
            <div className="py-10 text-center text-slate-500">
              <span className="material-symbols-outlined text-[30px] animate-spin text-[#0866ff] block mb-2 mx-auto">
                progress_activity
              </span>
              <span className="text-xs">Đang tải danh sách hóa đơn...</span>
            </div>
          ) : error ? (
            <div className="py-8 px-4 text-center">
              <div className="inline-flex flex-col items-center gap-2 text-rose-700 bg-rose-50/70 border border-rose-200 rounded-2xl px-4 py-4">
                <span className="material-symbols-outlined text-[24px] text-rose-600">error</span>
                <span className="text-xs font-semibold">Không thể tải hàng chờ thu ngân: {error}</span>
                <button
                  type="button"
                  onClick={() => dispatch(fetchBillingQueue({ tab, search, page, limit: pageSize }))}
                  className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">refresh</span>
                  <span>Thử lại</span>
                </button>
              </div>
            </div>
          ) : records.length === 0 ? (
            <div className="py-10 text-center text-slate-600 px-4">
              <span className="material-symbols-outlined text-[36px] text-slate-400 block mb-1 mx-auto">inbox</span>
              <p className="text-xs font-semibold">Không có dữ liệu phù hợp.</p>
            </div>
          ) : (
            records.map((rec, index) => {
              const isWorkOrder =
                rec.type === 'WORK_ORDER' || (!rec.invoiceNumber && Boolean(rec.workOrderId));
              const rowKey = isWorkOrder
                ? `wo-m-${rec.workOrderId ?? rec.id ?? index}`
                : `inv-m-${rec.id ?? rec.invoiceNumber ?? index}`;
              const plate = rec.vehicle?.licensePlate || (rec.vehicle as { license_plate?: string })?.license_plate || '-';
              const custName = rec.customer?.fullName || (rec.customer as { full_name?: string })?.full_name || '-';

              return (
                <div key={rowKey} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    {isWorkOrder ? (
                      <span className="font-mono font-bold text-xs text-[#0050cd]">{rec.woNumber}</span>
                    ) : (
                      <Link href={`/staff/billing/${rec.id}`} className="font-mono font-bold text-xs text-[#0050cd] hover:underline">
                        {rec.invoiceNumber}
                      </Link>
                    )}
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold tracking-wider uppercase whitespace-nowrap">
                      {plate}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{custName}</p>
                      <p className="text-slate-500 font-mono tabular-nums">{rec.customer?.phone || '-'}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <p className="font-mono tabular-nums font-bold text-slate-900 flex items-center justify-end gap-1.5">
                        {(isWorkOrder ? (rec.estimatedTotal ?? 0) : (rec.totalAmount ?? 0)) === 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-purple-100 text-purple-800 border border-purple-200">
                            Bảo hành 0đ
                          </span>
                        )}
                        <span>{formatVND(isWorkOrder ? (rec.estimatedTotal ?? 0) : (rec.totalAmount ?? 0))}</span>
                      </p>
                      {!isWorkOrder && rec.amountDue !== undefined && rec.amountDue > 0 && (
                        <p className="text-[11px] font-mono tabular-nums font-semibold text-amber-700">
                          Còn thu: {formatVND(rec.amountDue)}
                        </p>
                      )}
                      {!isWorkOrder && <InvoiceStatusBadge status={(rec.status || 'DRAFT') as 'DRAFT' | 'ISSUED' | 'PAID' | 'CANCELLED'} />}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {isWorkOrder ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedWoId(rec.workOrderId!);
                          setIsCreateModalOpen(true);
                        }}
                        className="min-h-10 px-3.5 rounded-xl bg-[#0866ff] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">receipt</span>
                        <span>Lập hóa đơn</span>
                      </button>
                    ) : (
                      <>
                        {(rec.status === 'ISSUED' || rec.status === 'PARTIALLY_PAID') && (
                          <button
                            type="button"
                            onClick={() => handleOpenPayment(rec.id!)}
                            className="min-h-10 px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]">payments</span>
                            <span>{rec.status === 'PARTIALLY_PAID' ? 'Thu tiền tiếp' : 'Thu tiền'}</span>
                          </button>
                        )}
                        <Link
                          href={`/staff/billing/${rec.id}`}
                          className="min-h-10 px-3.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <span>Chi tiết</span>
                          <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 5. Pagination */}
        {pagination.total > 0 && (
          <TablePagination
            totalRecords={pagination.total}
            totalPages={Math.max(1, pagination.totalPages)}
            currentPage={pagination.currentPage}
            onPageChange={(p) => dispatch(setPage(p))}
            currentCount={records.length}
            recordLabel={tab === 'PENDING' ? 'lệnh sửa chữa' : 'hóa đơn'}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={(size) => {
              setPageSize(size);
              dispatch(setPage(1));
            }}
          />
        )}
      </div>

      {/* Modal tạo hóa đơn nháp */}
      {isCreateModalOpen && selectedWoId && (
        <CreateInvoiceDraftModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setSelectedWoId(null);
          }}
          workOrderId={selectedWoId}
          onSuccess={() => {
            dispatch(fetchBillingQueue({ tab, search, page, limit: pageSize }));
          }}
        />
      )}

      {/* Modal thanh toán */}
      {isPaymentModalOpen && selectedInvoice && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => {
            setIsPaymentModalOpen(false);
            setSelectedInvoice(null);
          }}
          invoice={selectedInvoice}
          onSuccess={() => {
            dispatch(fetchBillingQueue({ tab, search, page, limit: pageSize }));
          }}
        />
      )}
    </div>
  );
}


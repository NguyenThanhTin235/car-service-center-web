'use client';

import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import dynamic from 'next/dynamic';
import {
  WorkOrder,
  WoJobPart,
  deleteJobPart,
} from '@/lib/api/work-order.api';
import TablePagination from '@/components/shared/TablePagination';
import { getPartEffectiveAvailable } from '@/lib/api/inventory.api';
import toast from 'react-hot-toast';

const AddPartModal = dynamic(() => import('../modals/AddPartModal'), { ssr: false });

interface TabPartsProps {
  workOrder?: WorkOrder;
  refetchWO?: () => void;
  isReadOnly?: boolean;
  setActiveTab?: (tabId: string) => void;
}

const PART_STATUS_MAP: Record<string, { label: string; bg: string; text: string }> = {
  PLANNED: { label: 'Đã lên kế hoạch', bg: 'bg-blue-500/10 border-blue-500/20', text: 'text-blue-700 dark:text-blue-400' },
  RESERVED: { label: 'Đã giữ chỗ', bg: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-700 dark:text-amber-400' },
  ISSUED: { label: 'Đã xuất kho', bg: 'bg-purple-500/10 border-purple-500/20', text: 'text-purple-700 dark:text-purple-400' },
  USED: { label: 'Đã sử dụng', bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-700 dark:text-emerald-400' },
  RETURNED: { label: 'Đã trả lại kho', bg: 'bg-slate-500/10 border-slate-500/20', text: 'text-slate-700 dark:text-slate-400' },
};

// Đồng bộ trạng thái và SL xuất kho phụ tùng theo từng giai đoạn trạng thái công việc
const getEffectivePartStatus = (part: WoJobPart) => {
  if (part.status === 'RETURNED') {
    return {
      status: 'RETURNED',
      issued: 0,
      ...PART_STATUS_MAP.RETURNED,
    };
  }
  if (part.status === 'USED') {
    const issuedQty = Number(part.issued_quantity) || Number(part.planned_quantity) || 0;
    const returnedQty = Number(part.returned_quantity) || 0;
    return {
      status: 'USED',
      issued: issuedQty,
      returned: returnedQty,
      used: Math.max(0, Number((issuedQty - returnedQty).toFixed(2))),
      ...PART_STATUS_MAP.USED,
    };
  }
  const jStatus = part.job?.status;
  if (jStatus === 'COMPLETED' || jStatus === 'PASSED') {
    return {
      status: 'USED',
      issued: Number(part.planned_quantity),
      returned: 0,
      used: Number(part.planned_quantity),
      ...PART_STATUS_MAP.USED,
    };
  }
  if (jStatus === 'IN_PROGRESS' || jStatus === 'REWORK') {
    return {
      status: 'ISSUED',
      issued: Number(part.planned_quantity),
      returned: 0,
      used: Number(part.planned_quantity),
      ...PART_STATUS_MAP.ISSUED,
    };
  }
  return {
    status: part.status,
    issued: Number(part.issued_quantity) || 0,
    returned: Number(part.returned_quantity) || 0,
    used: Number(part.planned_quantity) || 0,
    ...(PART_STATUS_MAP[part.status] || PART_STATUS_MAP.PLANNED),
  };
};

const ITEMS_PER_PAGE = 10;

export default function TabParts({ workOrder, refetchWO, isReadOnly = false, setActiveTab }: TabPartsProps) {
  const woServices = workOrder?.services;
  const parts = useMemo<WoJobPart[]>(() => {
    if (!woServices) return [];
    return woServices.flatMap((s) =>
      (s.jobs || []).flatMap((j) =>
        (j.parts || []).map((p) => ({
          ...p,
          job: p.job || { id: j.id, name: j.name, wo_service: { id: s.id, name: s.name } },
        }))
      )
    );
  }, [woServices]);
  const loading = false;

  // Pagination state (5 items per page)
  const [currentPage, setCurrentPage] = useState(1);

  // Filters & search
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK'>('ALL');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<WoJobPart | null>(null);
  const [preselectedJobId, setPreselectedJobId] = useState<number | null>(null);

  const [deletingPartId, setDeletingPartId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isWOClosed = isReadOnly || ['CLOSED', 'CANCELLED', 'RELEASED'].includes(workOrder?.status || '');

  const fetchParts = useCallback(() => {
    setError(null);
    if (refetchWO) refetchWO();
  }, [refetchWO]);

  const handleModalSuccess = () => {
    if (refetchWO) refetchWO();
  };

  const handleDeletePart = async (part: WoJobPart) => {
    if (!workOrder) return;
    if (Number(part.issued_quantity) > 0) {
      toast.error('Phụ tùng này đã được xuất kho thi công, không thể xóa trực tiếp. Vui lòng hoàn trả kho trước.');
      return;
    }

    try {
      setDeletingPartId(part.id);
      const res = await deleteJobPart(workOrder.id, part.job_id, part.id);
      if (res.success) {
        toast.success('Đã xóa phụ tùng khỏi công việc');
        if (refetchWO) refetchWO();
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi xóa phụ tùng');
    } finally {
      setDeletingPartId(null);
    }
  };

  const allJobs = useMemo(() => {
    const list: Array<{ id: number; name: string }> = [];
    (workOrder?.services || []).forEach((service) => {
      (service.jobs || []).forEach((job) => {
        list.push({ id: job.id, name: job.name });
      });
    });
    return list;
  }, [workOrder]);

  const filteredParts = useMemo(() => {
    return parts.filter((part) => {
      const sku = part.item?.sku?.toLowerCase() || '';
      const name = part.item?.part_category?.name?.toLowerCase() || '';
      const brand = part.item?.brand?.name?.toLowerCase() || '';
      const jobName = part.job?.name?.toLowerCase() || '';
      const query = deferredSearch.trim().toLowerCase();

      const matchesSearch = !query || sku.includes(query) || name.includes(query) || brand.includes(query) || jobName.includes(query);
      const matchesJob = selectedJobFilter === 'ALL' || String(part.job_id) === selectedJobFilter;

      let matchesStock = true;
      const { isShortage } = getPartEffectiveAvailable(part);
      if (stockFilter === 'IN_STOCK') {
        matchesStock = !isShortage;
      } else if (stockFilter === 'OUT_OF_STOCK') {
        matchesStock = isShortage;
      }

      return matchesSearch && matchesJob && matchesStock;
    });
  }, [parts, deferredSearch, selectedJobFilter, stockFilter]);

  useEffect(() => {
    queueMicrotask(() => {
      setCurrentPage(1);
    });
  }, [deferredSearch, selectedJobFilter, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredParts.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      queueMicrotask(() => {
        setCurrentPage(totalPages);
      });
    }
  }, [totalPages, currentPage]);

  const paginatedParts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredParts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredParts, currentPage]);

  // Statistics KPIs
  const stats = useMemo(() => {
    const totalItems = parts.length;
    const totalEstimatedCost = parts.reduce((sum, p) => {
      return sum + Number(p.planned_quantity) * Number(p.unit_price);
    }, 0);
    const shortagesCount = parts.filter((p) => getPartEffectiveAvailable(p).isShortage).length;

    return { totalItems, totalEstimatedCost, shortagesCount };
  }, [parts]);

  if (!workOrder) return null;

  return (
    <div className="space-y-6">
      {/* 1. KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total distinct parts */}
        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[26px]">category</span>
          </div>
          <div>
            <div className="text-xs text-on-surface-variant font-medium">Tổng loại phụ tùng</div>
            <div className="text-lg font-mono font-bold text-on-surface mt-0.5 tabular-nums">
              {stats.totalItems} <span className="text-xs font-sans font-normal text-on-surface-variant">mặt hàng</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total estimated cost */}
        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <span className="material-symbols-outlined text-[26px]">payments</span>
          </div>
          <div>
            <div className="text-xs text-on-surface-variant font-medium">Chi phí phụ tùng dự kiến</div>
            <div className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
              {stats.totalEstimatedCost.toLocaleString('vi-VN')} <span className="text-xs font-sans font-normal">VNĐ</span>
            </div>
          </div>
        </div>

        {/* Card 3: Stock Shortages */}
        <div
          className={`border p-4 rounded-2xl flex items-center gap-4 shadow-sm transition-colors ${
            stats.shortagesCount > 0
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
              : 'bg-surface-container-lowest border-outline-variant'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              stats.shortagesCount > 0 ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[26px]">
              {stats.shortagesCount > 0 ? 'warning' : 'inventory'}
            </span>
          </div>
          <div>
            <div className="text-xs font-medium">
              {stats.shortagesCount > 0 ? 'Cảnh báo thiếu kho' : 'Tình trạng tồn kho'}
            </div>
            <div className="text-lg font-bold mt-0.5 tabular-nums">
              {stats.shortagesCount > 0 ? (
                <span className="font-mono">
                  {stats.shortagesCount} <span className="text-xs font-sans font-normal">mặt hàng thiếu</span>
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400">Sẵn sàng cấp phát</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 1b. Stock Shortage Alert Banner (applies to both Warranty & Normal WO) */}
      {stats.shortagesCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-start gap-3">
          <span className="material-symbols-outlined text-[22px] text-amber-600 shrink-0 mt-0.5">warning</span>
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-bold">
              Cảnh báo thiếu hụt tồn kho ({stats.shortagesCount} phụ tùng có tồn khả dụng = 0 hoặc không đủ định mức)
            </p>
            <p className="text-amber-800 dark:text-amber-300">
              Vui lòng liên hệ bộ phận kho để đặt hàng phụ tùng từ nhà cung cấp hoặc bấm chỉnh sửa/chọn linh kiện tương đương thay thế trước khi thi công.
            </p>
          </div>
        </div>
      )}

      {/* 2. Toolbar: Search, Filters, Add Button */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-surface-container-lowest p-3.5 border border-outline-variant rounded-2xl shadow-sm">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {/* Search input */}
          <div className="relative flex-1 min-w-[160px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
              search
            </span>
            <input
              type="text"
              placeholder="Tìm theo SKU, tên, hãng, công việc..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-outline-variant bg-surface text-on-surface text-body-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Job Filter */}
          <select
            value={selectedJobFilter}
            onChange={(e) => setSelectedJobFilter(e.target.value)}
            className="px-2.5 lg:px-3 py-2 rounded-xl border border-outline-variant bg-surface text-on-surface text-body-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary max-w-[160px] lg:max-w-[200px] truncate"
          >
            <option value="ALL">Tất cả công việc</option>
            {allJobs.map((j) => (
              <option key={j.id} value={String(j.id)}>
                {j.name}
              </option>
            ))}
          </select>

          {/* Stock filter */}
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK')}
            className="px-3 py-2 rounded-xl border border-outline-variant bg-surface text-on-surface text-body-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="ALL">Tất cả trạng thái kho</option>
            <option value="IN_STOCK">Đủ tồn kho</option>
            <option value="OUT_OF_STOCK">Thiếu hàng / Cần nhập</option>
          </select>
        </div>

        {/* Action Button: Add Part */}
        {!isWOClosed && (
          <button
            onClick={() => {
              setEditingPart(null);
              setPreselectedJobId(null);
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary hover:bg-primary/90 font-semibold text-body-medium rounded-xl shadow-sm transition-all shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            Khai báo phụ tùng
          </button>
        )}
      </div>

      {/* 3. Table of Parts */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
        {error ? (
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-rose-50 text-rose-800 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              <span className="material-symbols-outlined text-[18px] text-rose-600">error</span>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchParts}
              className="sa-press px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer self-start sm:self-auto"
            >
              Thử lại
            </button>
          </div>
        ) : loading ? (
          <div className="p-12 text-center text-on-surface-variant flex items-center justify-center gap-2">
            <span className="material-symbols-outlined animate-spin text-[24px] text-primary">progress_activity</span>
            Đang tải dữ liệu phụ tùng...
          </div>
        ) : filteredParts.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mx-auto text-on-surface-variant mb-3">
              <span className="material-symbols-outlined text-[32px]">inventory_2</span>
            </div>
            <h4 className="text-base font-bold text-on-surface">Chưa có phụ tùng nào</h4>
            <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
              {search || selectedJobFilter !== 'ALL' || stockFilter !== 'ALL'
                ? 'Không tìm thấy phụ tùng phù hợp với bộ lọc hiện tại.'
                : 'Chưa có phụ tùng hay vật tư nào được khai báo cho phiếu này.'}
            </p>
            {!isWOClosed && !search && selectedJobFilter === 'ALL' && stockFilter === 'ALL' && (
              <button
                onClick={() => {
                  setEditingPart(null);
                  setPreselectedJobId(null);
                  setIsModalOpen(true);
                }}
                className="sa-press mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary hover:bg-primary-container font-semibold text-sm rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                Khai báo phụ tùng ngay
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto styled-scrollbar">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-container-low/40 text-on-surface-variant text-xs uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4 hidden xl:table-cell whitespace-nowrap">Mã</th>
                  <th className="py-3 px-2.5 lg:px-4 min-w-[170px]">Tên phụ tùng & Hãng</th>
                  <th className="py-3 px-2.5 lg:px-4 min-w-[150px]">Công việc áp dụng</th>
                  <th className="py-3 px-2 lg:px-4 text-center whitespace-nowrap">Khả dụng / Tồn</th>
                  <th className="py-3 px-2 text-center lg:hidden whitespace-nowrap">DK / Xuất</th>
                  <th className="py-3 px-4 text-center hidden lg:table-cell whitespace-nowrap">SL Dự kiến</th>
                  <th className="py-3 px-4 text-center hidden lg:table-cell whitespace-nowrap">SL Xuất</th>
                  <th className="py-3 px-4 text-right hidden lg:table-cell whitespace-nowrap">Đơn giá</th>
                  <th className="py-3 px-2.5 lg:px-4 text-right whitespace-nowrap">Thành tiền</th>
                  <th className="py-3 px-2.5 lg:px-4 text-center whitespace-nowrap">Trạng thái</th>
                  {!isWOClosed && <th className="py-3 px-2 lg:px-4 text-center whitespace-nowrap">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {paginatedParts.map((part) => {
                  const { onHand, reserved, effectiveAvailable, isShortage } = getPartEffectiveAvailable(part);
                  const planned = Number(part.planned_quantity) || 0;
                  const effective = getEffectivePartStatus(part);
                  const issued = effective.issued;
                  const effWithReturns = effective as { issued: number; status: string; returned?: number; used?: number };
                  const returnedQty = Number(effWithReturns.returned) || 0;
                  const billedQty =
                    effective.status === 'RETURNED'
                      ? 0
                      : returnedQty > 0
                        ? Number(effWithReturns.used) || 0
                        : planned;
                  const unitPrice = Number(part.unit_price) || 0;
                  const total = billedQty * unitPrice;
                  const statusInfo = effective;

                  return (
                    <tr key={part.id} className="hover:bg-surface-container-low/50 transition-colors">
                      {/* SKU */}
                      <td className="py-3 px-4 font-mono font-bold text-primary text-body-small whitespace-nowrap hidden xl:table-cell">
                        {part.item?.sku || 'N/A'}
                      </td>

                      {/* Part Name & Brand */}
                      <td className="py-3 px-2.5 lg:px-4">
                        <div className="xl:hidden mb-1">
                          <span className="inline-block font-mono font-bold text-primary text-[11px] bg-primary/10 px-1.5 py-0.5 rounded">
                            {part.item?.sku || 'N/A'}
                          </span>
                        </div>
                        <div className="font-semibold text-on-surface">
                          {part.item?.part_category?.name || 'Phụ tùng chưa rõ'}
                        </div>
                        <div className="text-body-small text-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          {part.item?.brand && <span className="whitespace-nowrap">Hãng: {part.item.brand.name}</span>}
                          <span className="whitespace-nowrap">ĐVT: {part.item?.part_category?.uom?.name || 'Cái'}</span>
                        </div>
                      </td>

                      {/* Job name */}
                      <td className="py-3 px-2.5 lg:px-4">
                        <div className="font-medium text-on-surface">{part.job?.name || 'Chưa rõ'}</div>
                        {part.job?.wo_service?.name && (
                          <div className="text-body-small text-on-surface-variant">
                            {part.job.wo_service.name}
                          </div>
                        )}
                      </td>

                      {/* Stock badge */}
                      <td className="py-3 px-2 lg:px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                            isShortage
                              ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {isShortage ? 'warning' : 'inventory_2'}
                          </span>
                          {effectiveAvailable}
                        </span>
                        {reserved > 0 && (
                          <div className="text-[10px] text-on-surface-variant mt-0.5 font-mono tabular-nums">
                            Tồn: {onHand} · Giữ: {reserved}
                          </div>
                        )}
                      </td>

                      {/* Compact Planned / Issued Qty (<lg) */}
                      <td className="py-3 px-2 text-center lg:hidden whitespace-nowrap tabular-nums">
                        <span className="font-bold text-on-surface">{planned}</span>
                        <span className="text-on-surface-variant mx-1">/</span>
                        <span className="font-medium text-on-surface-variant">{issued}</span>
                      </td>

                      {/* Planned Qty (lg+) */}
                      <td className="py-3 px-4 text-center font-bold text-on-surface hidden lg:table-cell tabular-nums">
                        {planned}
                      </td>

                      {/* Issued Qty (lg+) */}
                      <td className="py-3 px-4 text-center font-medium text-on-surface-variant hidden lg:table-cell tabular-nums">
                        <div>{issued}</div>
                        {returnedQty > 0 && (
                          <div className="text-[11px] font-semibold text-amber-700 mt-0.5">
                            Hoàn: {returnedQty} • Dùng: {billedQty}
                          </div>
                        )}
                      </td>

                      {/* Unit Price (lg+) */}
                      <td className="py-3 px-4 text-right font-medium text-on-surface whitespace-nowrap hidden lg:table-cell tabular-nums">
                        {unitPrice.toLocaleString('vi-VN')} đ
                      </td>

                      {/* Total */}
                      <td className="py-3 px-2.5 lg:px-4 text-right font-bold text-primary whitespace-nowrap tabular-nums">
                        <div>{total.toLocaleString('vi-VN')} đ</div>
                        <div className="lg:hidden text-[11px] font-normal text-on-surface-variant mt-0.5">
                          {billedQty} × {unitPrice.toLocaleString('vi-VN')} đ
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-2.5 lg:px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.bg} ${statusInfo.text}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* Actions */}
                      {!isWOClosed && (
                        <td className="py-3 px-2 lg:px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-0.5">
                            {/* Edit */}
                            <button
                              onClick={() => {
                                setEditingPart(part);
                                setIsModalOpen(true);
                              }}
                              title="Chỉnh sửa số lượng / đơn giá"
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[18px]">edit</span>
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => handleDeletePart(part)}
                              disabled={deletingPartId === part.id || issued > 0}
                              title={
                                issued > 0
                                  ? 'Không thể xóa phụ tùng đã xuất kho'
                                  : 'Xóa phụ tùng khỏi công việc'
                              }
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-error/10 hover:text-error disabled:opacity-40 transition-colors cursor-pointer"
                            >
                              {deletingPartId === part.id ? (
                                <span className="material-symbols-outlined animate-spin text-[16px]">
                                  progress_activity
                                </span>
                              ) : (
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              )}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer (5 items per page) */}
          {!loading && filteredParts.length > 0 && (
            <TablePagination
              totalRecords={filteredParts.length}
              totalPages={totalPages}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              currentCount={paginatedParts.length}
              recordLabel="phụ tùng"
            />
          )}
        </>
      )}
    </div>

      {/* Next-Step Lifecycle CTA */}
      {setActiveTab && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-slate-900">Bước tiếp theo:</span> Tổng hợp nhân công &amp; phụ tùng để lập báo giá gửi khách hàng.
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('quotation')}
            className="sa-press inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0c2340] hover:bg-[#0050cd] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <span>Tiếp tục: Lập &amp; gửi báo giá</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      {/* 4. Modal Add/Edit Part */}
      {isModalOpen && (
        <AddPartModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingPart(null);
            setPreselectedJobId(null);
          }}
          workOrder={workOrder}
          preselectedJobId={preselectedJobId}
          editingPart={editingPart}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
}

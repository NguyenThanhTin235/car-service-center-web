'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  auditLogApi,
  AuditLogDetail,
  AuditLogListItem,
  AuditLogMeta,
  AuditLogQueryParams,
} from '@/lib/api/audit-log.api';
import AuditLogFilters, { QuickDatePreset } from '@/components/admin/audit-logs/AuditLogFilters';
import AuditLogTable from '@/components/admin/audit-logs/AuditLogTable';
import AuditLogDetailDrawer from '@/components/admin/audit-logs/AuditLogDetailDrawer';

function getDateRangeForPreset(preset: QuickDatePreset): { fromDate?: string; toDate?: string } {
  const now = new Date();
  if (preset === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { fromDate: start.toISOString(), toDate: now.toISOString() };
  }
  if (preset === '7d') {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { fromDate: start.toISOString(), toDate: now.toISOString() };
  }
  if (preset === '30d') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { fromDate: start.toISOString(), toDate: now.toISOString() };
  }
  return {};
}

export default function AuditLogsPage() {
  const [preset, setPreset] = useState<QuickDatePreset>('30d');
  const [filters, setFilters] = useState<AuditLogQueryParams>(() => ({
    page: 1,
    limit: 10,
    sortOrder: 'desc',
    ...getDateRangeForPreset('30d'),
  }));

  const [meta, setMeta] = useState<AuditLogMeta | null>(null);
  const [items, setItems] = useState<AuditLogListItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Detail Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<AuditLogDetail | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const loadMeta = useCallback(async () => {
    try {
      const data = await auditLogApi.getMeta();
      setMeta(data);
    } catch {
      // Non-blocking: filter dropdowns degrade gracefully
    }
  }, []);

  const loadList = useCallback(async (query: AuditLogQueryParams) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await auditLogApi.getList(query, controller.signal);
      if (controller.signal.aborted) return;
      setItems(res.data || []);
      setPagination(res.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err: unknown) {
      const e = err as { name?: string; code?: string; response?: { status?: number; data?: { message?: string } } };
      if (
        controller.signal.aborted ||
        e?.name === 'AbortError' ||
        e?.name === 'CanceledError' ||
        e?.code === 'ERR_CANCELED'
      ) {
        return;
      }
      const status = e?.response?.status;
      if (status === 403) {
        setError('Bạn không có quyền xem Nhật ký hệ thống (chỉ dành cho Quản trị viên).');
      } else {
        setError(e?.response?.data?.message || 'Không thể tải danh sách nhật ký hệ thống.');
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await auditLogApi.getMeta();
        if (active) setMeta(data);
      } catch {
        // Non-blocking: filter dropdowns degrade gracefully
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current = controller;

    (async () => {
      try {
        const res = await auditLogApi.getList(filters, controller.signal);
        if (controller.signal.aborted) return;
        setItems(res.data || []);
        setPagination(res.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
      } catch (err: unknown) {
        const e = err as { name?: string; code?: string; response?: { status?: number; data?: { message?: string } } };
        if (
          controller.signal.aborted ||
          e?.name === 'AbortError' ||
          e?.name === 'CanceledError' ||
          e?.code === 'ERR_CANCELED'
        ) {
          return;
        }
        const status = e?.response?.status;
        if (status === 403) {
          setError('Bạn không có quyền xem Nhật ký hệ thống (chỉ dành cho Quản trị viên).');
        } else {
          setError(e?.response?.data?.message || 'Không thể tải danh sách nhật ký hệ thống.');
        }
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [filters]);

  const handleFiltersChange = useCallback((patch: Partial<AuditLogQueryParams>) => {
    setLoading(true);
    setError(null);
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePresetChange = useCallback((nextPreset: QuickDatePreset) => {
    setPreset(nextPreset);
    setLoading(true);
    setError(null);
    if (nextPreset === 'custom') {
      setFilters((prev) => ({ ...prev, page: 1 }));
    } else {
      const range = getDateRangeForPreset(nextPreset);
      setFilters((prev) => ({ ...prev, ...range, page: 1 }));
    }
  }, []);

  const handleReset = useCallback(() => {
    setPreset('30d');
    setLoading(true);
    setError(null);
    setFilters({
      page: 1,
      limit: 10,
      sortOrder: 'desc',
      ...getDateRangeForPreset('30d'),
    });
  }, []);

  const handleOpenDetail = useCallback(async (id: number) => {
    setDrawerOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setSelectedDetail(null);
    try {
      const detail = await auditLogApi.getById(id);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setDetailError(e?.response?.data?.message || 'Không thể tải chi tiết bản ghi.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleExportExcel = useCallback(async () => {
    setExporting(true);
    try {
      const result = await auditLogApi.exportExcel(filters);
      toast.success(`Đã xuất ${result.rowCount.toLocaleString('vi-VN')} dòng ra file Excel`);
      void loadMeta();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Xuất Excel thất bại (tối đa 31 ngày/lần)');
    } finally {
      setExporting(false);
    }
  }, [filters, loadMeta]);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.module ||
      filters.action ||
      filters.actorRole ||
      filters.status ||
      filters.requestId
  );

  return (
    <div className="space-y-5">
      {/* 2 Compact KPI Cards + Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-stretch lg:justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          <div className="relative rounded-2xl bg-[#0c2340] text-white p-4 shadow-md overflow-hidden">
            <div className="absolute inset-0 saas-subtle-grid pointer-events-none opacity-40" />
            <div className="relative z-10">
              <div className="text-xs font-medium text-zinc-300">Sự kiện hôm nay</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white mt-1.5">
                {meta ? meta.stats.todayCount.toLocaleString('vi-VN') : '—'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleFiltersChange({ status: 'FAILURE', page: 1 })}
            className="text-left rounded-2xl bg-[#0050cd] text-white p-4 shadow-md shadow-[#0050cd]/20 hover:bg-[#0044b0] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-blue-100">Sự kiện thất bại (24h)</span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-semibold border border-white/20">
                Lọc nhanh →
              </span>
            </div>
            <div className="text-2xl font-extrabold font-mono tabular-nums text-white mt-1.5">
              {meta ? meta.stats.failedLast24hCount.toLocaleString('vi-VN') : '—'}
            </div>
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              if (preset !== 'custom') {
                setFilters((prev) => ({ ...prev, ...getDateRangeForPreset(preset) }));
                await loadMeta();
              } else {
                await Promise.all([loadMeta(), loadList(filters)]);
              }
              toast.success('Đã làm mới nhật ký hệ thống');
            }}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span
              className={`material-symbols-outlined text-[17px] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>{loading ? 'Đang làm mới...' : 'Làm mới'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exporting || loading}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0050cd] text-white text-xs font-medium hover:bg-[#003ea1] disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              download
            </span>
            <span>{exporting ? 'Đang xuất...' : 'Xuất Excel'}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <AuditLogFilters
        filters={filters}
        preset={preset}
        meta={meta}
        onFiltersChange={handleFiltersChange}
        onPresetChange={handlePresetChange}
        onReset={handleReset}
      />

      {/* 4-State UI: Error / Loading / Empty / Data */}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center space-y-3"
        >
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() => void loadList(filters)}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
          >
            Thử lại
          </button>
        </div>
      ) : loading && items.length === 0 ? (
        <div
          aria-busy="true"
          aria-label="Đang tải nhật ký hệ thống"
          className="rounded-xl bg-white border border-slate-200/90 p-4 space-y-3"
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : !loading && items.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200/90 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <svg
              className="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l4 2" />
            </svg>
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            {hasActiveFilters
              ? 'Không tìm thấy bản ghi nhật ký phù hợp'
              : 'Chưa có nhật ký hệ thống trong khoảng thời gian này'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Thử thay đổi từ khóa tìm kiếm, nới rộng khoảng thời gian hoặc xóa bộ lọc để xem thêm kết quả.'
              : 'Các sự kiện đăng nhập, cấu hình và thay đổi dữ liệu sẽ tự động được ghi nhận tại đây.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Xóa toàn bộ bộ lọc
            </button>
          )}
        </div>
      ) : (
        <AuditLogTable
          items={items}
          loading={loading}
          page={pagination.page}
          limit={pagination.limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={(nextPage) => handleFiltersChange({ page: nextPage })}
          onLimitChange={(nextLimit) => handleFiltersChange({ limit: nextLimit, page: 1 })}
          onSelectItem={handleOpenDetail}
        />
      )}

      {/* Detail Slide-over Drawer */}
      <AuditLogDetailDrawer
        open={drawerOpen}
        loading={detailLoading}
        error={detailError}
        detail={selectedDetail}
        onClose={() => setDrawerOpen(false)}
        onFilterByRequestId={(reqId) => handleFiltersChange({ requestId: reqId, page: 1 })}
      />
    </div>
  );
}

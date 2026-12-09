'use client';

import React, { useEffect, useState } from 'react';
import { AuditLogMeta, AuditLogQueryParams } from '@/lib/api/audit-log.api';

export type QuickDatePreset = 'today' | '7d' | '30d' | 'custom';

interface AuditLogFiltersProps {
  filters: AuditLogQueryParams;
  preset: QuickDatePreset;
  meta: AuditLogMeta | null;
  onFiltersChange: (next: Partial<AuditLogQueryParams>) => void;
  onPresetChange: (preset: QuickDatePreset) => void;
  onReset: () => void;
}

export default function AuditLogFilters({
  filters,
  preset,
  meta,
  onFiltersChange,
  onPresetChange,
  onReset,
}: AuditLogFiltersProps) {
  const [searchText, setSearchText] = useState(filters.search || '');

  useEffect(() => {
    queueMicrotask(() => setSearchText(filters.search || ''));
  }, [filters.search]);

  // Debounced search (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if ((filters.search || '') !== searchText) {
        onFiltersChange({ search: searchText.trim(), page: 1 });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, onFiltersChange]);

  const activeFilterCount = [
    filters.search,
    filters.module,
    filters.action,
    filters.actorRole,
    filters.status,
    filters.requestId,
    preset !== '30d' ? preset : '',
  ].filter(Boolean).length;

  return (
    <section
      aria-label="Bộ lọc nhật ký hệ thống"
      className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs space-y-3"
    >
      {/* Row 1: Search + Quick Date Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <span
            className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Tìm theo email, tên, mã đối tượng (WO/INV), mô tả, Request ID..."
            aria-label="Tìm kiếm nhật ký"
            className="w-full h-10 pl-9 pr-9 rounded-lg border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30 focus:border-[#0050cd] focus:bg-white transition-colors"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Khoảng thời gian nhanh">
          {(
            [
              { key: 'today', label: 'Hôm nay' },
              { key: '7d', label: '7 ngày' },
              { key: '30d', label: '30 ngày' },
              { key: 'custom', label: 'Tùy chọn' },
            ] as const
          ).map((item) => {
            const active = preset === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPresetChange(item.key)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#0050cd] text-white border-[#0050cd]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Date Pickers when preset === 'custom' */}
      {preset === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Từ ngày
            </label>
            <input
              type="date"
              value={filters.fromDate ? filters.fromDate.slice(0, 10) : ''}
              onChange={(e) =>
                onFiltersChange({
                  fromDate: e.target.value ? new Date(`${e.target.value}T00:00:00`).toISOString() : undefined,
                  page: 1,
                })
              }
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Đến ngày
            </label>
            <input
              type="date"
              value={filters.toDate ? filters.toDate.slice(0, 10) : ''}
              onChange={(e) =>
                onFiltersChange({
                  toDate: e.target.value ? new Date(`${e.target.value}T23:59:59.999`).toISOString() : undefined,
                  page: 1,
                })
              }
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30"
            />
          </div>
        </div>
      )}

      {/* Row 2: Dropdowns + Reset */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <select
          aria-label="Lọc theo phân hệ"
          value={filters.module || ''}
          onChange={(e) => onFiltersChange({ module: e.target.value || undefined, page: 1 })}
          className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30"
        >
          <option value="">Tất cả phân hệ</option>
          {meta?.modules.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo hành động"
          value={filters.action || ''}
          onChange={(e) => onFiltersChange({ action: e.target.value || undefined, page: 1 })}
          className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30"
        >
          <option value="">Tất cả hành động</option>
          {meta?.actions.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo vai trò"
          value={filters.actorRole || ''}
          onChange={(e) => onFiltersChange({ actorRole: e.target.value || undefined, page: 1 })}
          className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30"
        >
          <option value="">Tất cả vai trò</option>
          {meta?.roles.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo kết quả"
          value={filters.status || ''}
          onChange={(e) =>
            onFiltersChange({
              status: (e.target.value as 'SUCCESS' | 'FAILURE' | '') || undefined,
              page: 1,
            })
          }
          className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0050cd]/30"
        >
          <option value="">Tất cả kết quả</option>
          <option value="SUCCESS">Thành công</option>
          <option value="FAILURE">Thất bại</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          disabled={activeFilterCount === 0}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M13.013 3H2l8 9.46V19l4 2v-8.54l.9-1.055" />
            <path d="m22 3-5 5" />
            <path d="m17 3 5 5" />
          </svg>
          <span>Đặt lại{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
        </button>
      </div>

      {/* Active Request ID pill if filtered by correlation */}
      {filters.requestId && (
        <div className="flex items-center gap-2 text-xs text-slate-600 pt-0.5">
          <span>Đang lọc theo Request ID:</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0050cd] border border-blue-200 font-mono">
            {filters.requestId}
            <button
              type="button"
              onClick={() => onFiltersChange({ requestId: undefined, page: 1 })}
              aria-label="Bỏ lọc Request ID"
              className="hover:text-rose-600"
            >
              ×
            </button>
          </span>
        </div>
      )}
    </section>
  );
}

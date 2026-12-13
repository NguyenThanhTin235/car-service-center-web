'use client';

import React from 'react';
import StatusPill, { StatusPillTone } from '@/components/shared/StatusPill';
import TablePagination from '@/components/shared/TablePagination';
import {
  AuditLogListItem,
  formatAuditEntityDisplay,
  getAuditActionLabel,
  getAuditModuleLabel,
  getAuditRoleBadgeStyle,
  getAuditRoleLabel,
} from '@/lib/api/audit-log.api';

interface AuditLogTableProps {
  items: AuditLogListItem[];
  loading: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSelectItem: (id: number) => void;
}

function getActionTone(action: string): StatusPillTone {
  switch (action) {
    case 'CREATE':
      return 'success';
    case 'DELETE':
    case 'LOGIN_FAILED':
    case 'ACCESS_DENIED':
      return 'danger';
    case 'STATUS_CHANGE':
    case 'CONFIG_CHANGE':
    case 'PERMISSION_CHANGE':
      return 'warning';
    case 'LOGIN':
    case 'LOGOUT':
    case 'EXPORT':
      return 'sky';
    default:
      return 'primary';
  }
}

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}:${ss}`;
}

export default function AuditLogTable({
  items,
  loading,
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  onSelectItem,
}: AuditLogTableProps) {
  return (
    <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Desktop Table (md+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3 text-center whitespace-nowrap">Thời gian</th>
              <th className="px-4 py-3 whitespace-nowrap">Người thực hiện</th>
              <th className="px-4 py-3 text-center whitespace-nowrap">Hành động</th>
              <th className="px-4 py-3 whitespace-nowrap">Phân hệ / Đối tượng</th>
              <th className="px-4 py-3">Mô tả sự kiện</th>
              <th className="px-4 py-3 text-center whitespace-nowrap">Kết quả</th>
              <th className="px-4 py-3 text-center whitespace-nowrap">Chi tiết</th>
            </tr>
          </thead>
          <tbody
            className={`divide-y divide-slate-100 text-xs transition-opacity ${
              loading ? 'opacity-55' : 'opacity-100'
            }`}
          >
            {items.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-slate-50/80 transition-colors group"
              >
                <td
                  className="px-4 py-3 text-center font-mono tabular-nums text-[11px] text-slate-600 whitespace-nowrap"
                  title={new Date(item.createdAt).toLocaleString('vi-VN')}
                >
                  {formatShortTime(item.createdAt)}
                </td>
                <td className="px-4 py-3 max-w-[240px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-medium text-slate-900 truncate">
                      {item.actorName || item.actorEmail || 'Hệ thống'}
                    </span>
                    {item.actorRole && (
                      <span
                        className={`inline-block shrink-0 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${getAuditRoleBadgeStyle(
                          item.actorRole
                        )}`}
                      >
                        {getAuditRoleLabel(item.actorRole)}
                      </span>
                    )}
                  </div>
                  {item.actorEmail && (
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.actorEmail}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <StatusPill
                    label={getAuditActionLabel(item.action)}
                    tone={getActionTone(item.action)}
                  />
                </td>
                <td className="px-4 py-3 max-w-[230px]">
                  <div className="text-[11px] font-medium text-slate-700 truncate">
                    {getAuditModuleLabel(item.module)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {formatAuditEntityDisplay(item.entityType, item.entityKey, item.entityId)}
                  </div>
                </td>
                <td className="px-4 py-3 max-w-[320px]">
                  <p className="text-slate-700 line-clamp-2 leading-snug">
                    {item.summary || '—'}
                  </p>
                </td>
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <StatusPill
                    label={item.status === 'SUCCESS' ? 'Thành công' : 'Thất bại'}
                    tone={item.status === 'SUCCESS' ? 'success' : 'danger'}
                  />
                </td>
                <td className="px-4 py-3 text-center whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#0050cd] hover:text-[#0050cd] transition-colors"
                  >
                    <span>Chi tiết</span>
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile / Tablet Card List (< md) */}
      <div className="md:hidden divide-y divide-slate-100">
        {items.map((item) => (
          <div key={item.id} className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                {formatShortTime(item.createdAt)}
              </span>
              <div className="flex items-center gap-1.5">
                <StatusPill
                  label={getAuditActionLabel(item.action)}
                  tone={getActionTone(item.action)}
                />
                <StatusPill
                  label={item.status === 'SUCCESS' ? 'Thành công' : 'Thất bại'}
                  tone={item.status === 'SUCCESS' ? 'success' : 'danger'}
                />
              </div>
            </div>
            <p className="text-xs font-medium text-slate-900 leading-snug">
              {item.summary || '—'}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-slate-600">
                <span className="font-medium truncate">
                  {item.actorName || item.actorEmail || 'Hệ thống'}
                </span>
                {item.actorRole && (
                  <span
                    className={`inline-block shrink-0 px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${getAuditRoleBadgeStyle(
                      item.actorRole
                    )}`}
                  >
                    {getAuditRoleLabel(item.actorRole)}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSelectItem(item.id)}
                className="min-h-[44px] px-3 rounded-lg border border-slate-200 text-xs font-medium text-[#0050cd] bg-blue-50/50 shrink-0"
              >
                Chi tiết
              </button>
            </div>
          </div>
        ))}
      </div>

      <TablePagination
        totalRecords={total}
        totalPages={totalPages}
        currentPage={page}
        currentCount={items.length}
        onPageChange={onPageChange}
        pageSize={limit}
        pageSizeOptions={[10, 20, 50, 100]}
        onPageSizeChange={onLimitChange}
        recordLabel="nhật ký"
      />
    </div>
  );
}

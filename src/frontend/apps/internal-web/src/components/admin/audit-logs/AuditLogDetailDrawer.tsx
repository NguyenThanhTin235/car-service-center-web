'use client';

import React, { useEffect, useState } from 'react';
import StatusPill from '@/components/shared/StatusPill';
import {
  AuditLogDetail,
  formatAuditEntityDisplay,
  getAuditActionLabel,
  getAuditModuleLabel,
  getAuditRoleBadgeStyle,
  getAuditRoleLabel,
} from '@/lib/api/audit-log.api';
import AuditLogDiffViewer from './AuditLogDiffViewer';

interface AuditLogDetailDrawerProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  detail: AuditLogDetail | null;
  onClose: () => void;
  onFilterByRequestId: (requestId: string) => void;
}

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name || email || 'HT').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AuditLogDetailDrawer({
  open,
  loading,
  error,
  detail,
  onClose,
  onFilterByRequestId,
}: AuditLogDetailDrawerProps) {
  const [copiedReqId, setCopiedReqId] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyRequestId = async (reqId: string) => {
    try {
      await navigator.clipboard.writeText(reqId);
      setCopiedReqId(true);
      setTimeout(() => setCopiedReqId(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isSuccess = detail?.status === 'SUCCESS';
  const actorDisplayName = detail?.actorName || detail?.user?.fullName || 'Hệ thống / Khách';
  const actorDisplayEmail = detail?.actorEmail || detail?.user?.email;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết nhật ký hệ thống"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-[#F6F8FC] h-full max-h-[100dvh] shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Drawer Header */}
        <div className="relative px-6 py-4 bg-[#0c2340] text-white flex items-center justify-between gap-3 overflow-hidden shrink-0">
          <div className="absolute inset-0 saas-subtle-grid pointer-events-none opacity-35" />
          <div className="relative z-10 min-w-0 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <svg
                className="w-4.5 h-4.5 text-blue-200"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 8v4l3 3" />
                <circle cx="12" cy="12" r="9" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white truncate">
                  Chi tiết nhật ký hệ thống
                </h2>
                {detail && (
                  <span className="px-2 py-0.5 rounded-md bg-white/15 border border-white/20 font-mono text-[11px] font-semibold text-blue-100">
                    #{detail.id}
                  </span>
                )}
              </div>
              {detail && (
                <p className="text-[11px] font-mono tabular-nums text-slate-300 mt-0.5 truncate">
                  {new Date(detail.createdAt).toLocaleString('vi-VN')} · {detail.createdAt}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết nhật ký"
            className="relative z-10 min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="space-y-4 animate-pulse" aria-busy="true">
              <div className="h-24 rounded-2xl bg-white border border-slate-200/80" />
              <div className="h-44 rounded-2xl bg-white border border-slate-200/80" />
              <div className="h-52 rounded-2xl bg-white border border-slate-200/80" />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 shadow-xs">
              {error}
            </div>
          ) : detail ? (
            <>
              {/* Block 1: Summary Hero Card */}
              <div
                className={`rounded-2xl border p-4 shadow-xs space-y-3 ${
                  isSuccess
                    ? 'bg-white border-emerald-200/80'
                    : 'bg-rose-50/40 border-rose-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusPill
                      label={isSuccess ? 'Thành công' : 'Thất bại'}
                      tone={isSuccess ? 'success' : 'danger'}
                    />
                    <StatusPill label={getAuditActionLabel(detail.action)} tone="primary" />
                    <StatusPill label={getAuditModuleLabel(detail.module)} tone="neutral" />
                  </div>
                  {detail.errorCode && (
                    <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200">
                      {detail.errorCode}
                    </span>
                  )}
                </div>

                <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                  {detail.summary || 'Không có mô tả sự kiện'}
                </p>
              </div>

              {/* Block 2: Forensic Metadata Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3.5">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-[#0050cd]" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Ngữ cảnh truy vết
                  </h3>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Actor */}
                  <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#0050cd]/10 text-[#0050cd] font-bold text-xs flex items-center justify-center shrink-0 border border-[#0050cd]/20">
                      {getInitials(actorDisplayName, actorDisplayEmail)}
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] text-slate-500">Người thực hiện</dt>
                      <dd className="font-semibold text-slate-900 truncate mt-0.5">
                        {actorDisplayName}
                      </dd>
                      {actorDisplayEmail && (
                        <dd className="font-mono text-[11px] text-slate-500 truncate">
                          {actorDisplayEmail}
                        </dd>
                      )}
                    </div>
                  </div>

                  {/* Role */}
                  <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-3 flex flex-col justify-center">
                    <dt className="text-[11px] text-slate-500">Vai trò tại thời điểm thao tác</dt>
                    <dd className="mt-1.5">
                      {detail.actorRole ? (
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md border text-xs font-semibold ${getAuditRoleBadgeStyle(
                            detail.actorRole
                          )}`}
                        >
                          {getAuditRoleLabel(detail.actorRole)}
                        </span>
                      ) : (
                        <span className="font-medium text-slate-900">—</span>
                      )}
                    </dd>
                  </div>

                  {/* Target Entity */}
                  <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-3">
                    <dt className="text-[11px] text-slate-500">Đối tượng tác động</dt>
                    <dd className="text-slate-900 font-semibold mt-1">
                      {formatAuditEntityDisplay(
                        detail.entityType,
                        detail.entityKey,
                        detail.entityId
                      )}
                    </dd>
                  </div>

                  {/* IP Address */}
                  <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-3">
                    <dt className="text-[11px] text-slate-500">Địa chỉ IP</dt>
                    <dd className="mt-1">
                      <span className="inline-block font-mono tabular-nums text-xs font-semibold text-slate-800 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                        {detail.ipAddress || '—'}
                      </span>
                    </dd>
                  </div>

                  {/* Request ID */}
                  <div className="sm:col-span-2 rounded-xl bg-slate-50/80 border border-slate-200/70 p-3">
                    <dt className="text-[11px] text-slate-500">Request ID (Correlation)</dt>
                    <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                        {detail.requestId || '—'}
                      </span>
                      {detail.requestId && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyRequestId(detail.requestId!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            {copiedReqId ? (
                              <svg
                                className="w-3 h-3 text-emerald-600"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            ) : (
                              <svg
                                className="w-3 h-3"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                            )}
                            <span>{copiedReqId ? 'Đã chép' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onFilterByRequestId(detail.requestId!);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-[11px] font-semibold text-[#0050cd] hover:bg-blue-100 transition-colors"
                          >
                            Lọc cùng Request ID
                          </button>
                        </>
                      )}
                    </dd>
                  </div>

                  {/* User Agent */}
                  <div className="sm:col-span-2 rounded-xl bg-slate-50/80 border border-slate-200/70 p-3">
                    <dt className="text-[11px] text-slate-500">Thiết bị / Trình duyệt (User Agent)</dt>
                    <dd className="font-mono text-[11px] text-slate-600 mt-1 break-all leading-relaxed">
                      {detail.userAgent || '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Block 3: Before / After Diff */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-emerald-600" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Dữ liệu thay đổi (Before / After)
                  </h3>
                </div>
                <AuditLogDiffViewer
                  beforeData={detail.beforeData}
                  afterData={detail.afterData}
                />
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

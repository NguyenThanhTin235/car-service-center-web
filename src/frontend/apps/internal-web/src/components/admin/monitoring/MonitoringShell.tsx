'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/monitoring', label: 'Tổng quan' },
  { href: '/monitoring/infrastructure', label: 'Hạ tầng & Đám mây' },
  { href: '/monitoring/application-api', label: 'Ứng dụng & API' },
  { href: '/monitoring/integrations', label: 'CSDL & Tích hợp' },
  { href: '/monitoring/business', label: 'Vận hành Nghiệp vụ' },
  { href: '/monitoring/security-alerts', label: 'Bảo mật & Cảnh báo' },
] as const;

interface MonitoringShellProps {
  lastUpdatedAt: Date | null;
  isRefreshing: boolean;
  isStale: boolean;
  pollIntervalSec: number;
  onRefresh: () => void;
  children: React.ReactNode;
}

export default function MonitoringShell({
  lastUpdatedAt,
  isRefreshing,
  isStale,
  pollIntervalSec,
  onRefresh,
  children,
}: MonitoringShellProps) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      {/* Top Bar: Sub-nav Tabs + Freshness & Refresh */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
          <nav
            aria-label="Phân hệ giám sát hệ thống"
            className="min-w-0 flex-1 flex items-center gap-1 overflow-x-auto pb-0.5 xl:pb-0"
          >
            {TABS.map((tab) => {
              const active = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0050cd] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-between xl:justify-end gap-2.5 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span
                className={`w-2 h-2 rounded-full ${
                  isStale ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                aria-hidden="true"
              />
              <span>
                {lastUpdatedAt ? (
                  <>
                    Cập nhật{' '}
                    <span className="font-mono tabular-nums font-medium text-slate-700">
                      {lastUpdatedAt.toLocaleTimeString('vi-VN')}
                    </span>
                  </>
                ) : (
                  'Đang đồng bộ...'
                )}
              </span>
              {pollIntervalSec > 0 && (
                <span className="hidden 2xl:inline text-slate-400">
                  · Tự động {pollIntervalSec}s
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              <span>{isRefreshing ? 'Đang tải...' : 'Làm mới'}</span>
            </button>
          </div>
        </div>

        {isStale && (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 flex items-center justify-between gap-2"
          >
            <span>
              Dữ liệu hiển thị có thể đã cũ do kết nối tạm gián đoạn. Hệ thống đang tự thử lại.
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="font-semibold underline hover:text-amber-950 shrink-0"
            >
              Thử lại ngay
            </button>
          </div>
        )}
      </div>

      {children}
    </div>
  );
}

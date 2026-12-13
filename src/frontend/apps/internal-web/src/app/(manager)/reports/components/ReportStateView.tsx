'use client';

import type { ReactNode } from 'react';
import type { ReportLoadState } from '../types';

export function ReportStateView({ state, onRetry, children }: { state: ReportLoadState; onRetry: () => void; children: ReactNode }) {
  if (state.status === 'loading') {
    return (
      <div aria-label="Đang tải báo cáo" aria-live="polite" className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />)}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 dark:border-rose-900 dark:bg-rose-950/50 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-rose-900 dark:text-rose-100">Báo cáo chưa tải được</p>
          <p className="mt-1 text-sm text-rose-800 dark:text-rose-200">{state.message}</p>
        </div>
        <button type="button" onClick={onRetry} className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800">
          Thử tải lại
        </button>
      </div>
    );
  }
  if (state.status === 'empty') {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
        <span aria-hidden="true" className="material-symbols-outlined text-4xl text-slate-400 dark:text-slate-500">monitoring</span>
        <p className="mt-3 font-semibold text-slate-900 dark:text-white">Chưa có dữ liệu trong kỳ này</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Thử đổi khoảng ngày để xem hoạt động của xưởng.</p>
        <div className="mt-6 text-left">{children}</div>
      </div>
    );
  }
  return <>{children}</>;
}

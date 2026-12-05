'use client';

import { useCallback, useEffect, useState } from 'react';
import { downloadReportExportJob, listReportExportJobs } from '../reportApi';
import { formatReportScope } from '../reportLabels';
import type { ReportExportJob } from '../types';

type JobsState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error'; message: string }
  | { status: 'data'; jobs: ReportExportJob[] };

const STATUS_LABEL: Record<ReportExportJob['status'], string> = {
  queued: 'Đang chờ',
  processing: 'Đang tạo',
  completed: 'Sẵn sàng',
  failed: 'Thất bại',
};

const STATUS_STYLE: Record<ReportExportJob['status'], string> = {
  queued: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  processing: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-200',
  completed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200',
  failed: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200',
};

export function RecentExportJobsPopover() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<JobsState>({ status: 'empty' });
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const jobs = await listReportExportJobs();
      setState(jobs.length ? { status: 'data', jobs } : { status: 'empty' });
    } catch (cause) {
      setState({ status: 'error', message: cause instanceof Error ? cause.message : 'Không thể tải danh sách tệp.' });
    }
  }, []);

  useEffect(() => {
    if (open) void refresh();
  }, [open, refresh]);

  const download = async (job: ReportExportJob) => {
    setDownloadingId(job.id);
    setDownloadError(null);
    try {
      await downloadReportExportJob(job.id);
    } catch (cause) {
      setDownloadError(cause instanceof Error ? cause.message : 'Không thể tải tệp báo cáo.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[17px]">history</span>
        Tệp gần đây
      </button>
      {open && (
        <section role="dialog" aria-label="Tệp báo cáo gần đây" className="absolute right-0 z-50 mt-2 w-[min(25rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Tệp báo cáo gần đây</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">Tệp tự hết hạn sau 24 giờ</p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => void refresh()} aria-label="Làm mới danh sách tệp" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Đóng" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </header>
          <div className="max-h-80 overflow-y-auto p-2" aria-live="polite">
            {state.status === 'loading' && <div className="space-y-2 p-2" aria-label="Đang tải tệp báo cáo"><div className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" /><div className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" /></div>}
            {state.status === 'empty' && <p className="px-3 py-8 text-center text-xs text-slate-500">Chưa có tệp xuất nền nào.</p>}
            {state.status === 'error' && <div className="p-3 text-center"><p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{state.message}</p><button type="button" onClick={() => void refresh()} className="mt-2 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-300">Thử tải lại</button></div>}
            {state.status === 'data' && <ul className="space-y-1">
              {state.jobs.map((job) => (
                <li key={job.id} className="rounded-lg px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{job.fileName}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{formatReportScope(job.scope)} · {job.format.toUpperCase()} · {new Date(job.requestedAt).toLocaleString('vi-VN')}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${STATUS_STYLE[job.status]}`}>{STATUS_LABEL[job.status]}</span>
                  </div>
                  {job.status === 'completed' && <button type="button" disabled={downloadingId === job.id} onClick={() => void download(job)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline disabled:opacity-60 dark:text-blue-300"><span aria-hidden="true" className="material-symbols-outlined text-[15px]">download</span>{downloadingId === job.id ? 'Đang tải…' : 'Tải xuống'}</button>}
                  {job.status === 'failed' && job.errorMessage && <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-300">{job.errorMessage}</p>}
                  {job.truncated && <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">Tệp bị giới hạn số dòng.</p>}
                </li>
              ))}
            </ul>}
            {downloadError && <p role="alert" className="mx-2 mb-2 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{downloadError}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

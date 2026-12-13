'use client';

import React, { useMemo, useState } from 'react';

interface AuditLogDiffViewerProps {
  beforeData: Record<string, unknown> | unknown[] | null;
  afterData: Record<string, unknown> | unknown[] | null;
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

export default function AuditLogDiffViewer({
  beforeData,
  afterData,
}: AuditLogDiffViewerProps) {
  const [mode, setMode] = useState<'diff' | 'json'>('diff');
  const [copied, setCopied] = useState(false);

  const hasAnyData = beforeData !== null || afterData !== null;

  const diffRows = useMemo(() => {
    const bObj =
      beforeData && typeof beforeData === 'object' && !Array.isArray(beforeData)
        ? (beforeData as Record<string, unknown>)
        : {};
    const aObj =
      afterData && typeof afterData === 'object' && !Array.isArray(afterData)
        ? (afterData as Record<string, unknown>)
        : {};

    const keys = Array.from(new Set([...Object.keys(bObj), ...Object.keys(aObj)]));
    return keys.map((key) => {
      const prev = bObj[key];
      const next = aObj[key];
      const changed = JSON.stringify(prev) !== JSON.stringify(next);
      return { key, prev, next, changed };
    });
  }, [beforeData, afterData]);

  const rawJsonText = useMemo(
    () => JSON.stringify({ before: beforeData, after: afterData }, null, 2),
    [beforeData, afterData]
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(rawJsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!hasAnyData) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500 text-center">
        Sự kiện này không làm thay đổi dữ liệu bản ghi (chỉ ghi nhận ngữ cảnh).
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
          <button
            type="button"
            onClick={() => setMode('diff')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              mode === 'diff'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            So sánh trực quan
          </button>
          <button
            type="button"
            onClick={() => setMode('json')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              mode === 'json'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Raw JSON
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyJson}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-50"
        >
          {copied ? (
            <svg
              className="w-3.5 h-3.5 text-emerald-600 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg
              className="w-3.5 h-3.5 shrink-0"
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
          <span>{copied ? 'Đã chép' : 'Copy JSON'}</span>
        </button>
      </div>

      {mode === 'diff' && diffRows.length > 0 ? (
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-3 py-2 font-semibold w-1/4">Trường</th>
                <th className="px-3 py-2 font-semibold w-[37.5%]">Trước (Before)</th>
                <th className="px-3 py-2 font-semibold w-[37.5%]">Sau (After)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {diffRows.map((row) => (
                <tr key={row.key} className={row.changed ? 'bg-amber-50/20' : 'bg-white'}>
                  <td className="px-3 py-2 font-mono text-[11px] font-medium text-slate-700 align-top break-all">
                    {row.key}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono text-[11px] align-top break-all ${
                      row.changed && row.prev !== undefined
                        ? 'bg-rose-50/80 text-rose-800'
                        : 'text-slate-500'
                    }`}
                  >
                    {formatCellValue(row.prev)}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono text-[11px] align-top break-all ${
                      row.changed && row.next !== undefined
                        ? 'bg-emerald-50/80 text-emerald-800'
                        : 'text-slate-700'
                    }`}
                  >
                    {formatCellValue(row.next)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-3.5 text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed">
          {rawJsonText}
        </pre>
      )}
    </div>
  );
}

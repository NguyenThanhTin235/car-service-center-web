'use client';

import React, { useCallback, useEffect, useState } from 'react';
import StatusPill, { StatusPillTone } from '@/components/shared/StatusPill';
import { InfraLogsData, monitoringApi, ParsedLogEvent } from '@/lib/api/monitoring.api';
import { formatLogLevel } from './monitoring-labels';

function levelTone(level: ParsedLogEvent['level']): StatusPillTone {
  if (level === 'ERROR') return 'danger';
  if (level === 'WARN') return 'warning';
  if (level === 'INFO') return 'primary';
  return 'neutral';
}

export default function CloudWatchLogViewer() {
  const [group, setGroup] = useState<'prod-app' | 'staging-app' | 'nginx'>('prod-app');
  const [level, setLevel] = useState<'INFO' | 'WARN' | 'ERROR' | ''>('');
  const [keyword, setKeyword] = useState('');
  const [stream, setStream] = useState('');

  const [data, setData] = useState<InfraLogsData | null>(null);
  const [events, setEvents] = useState<ParsedLogEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const runQuery = useCallback(
    async (nextToken?: string) => {
      if (nextToken) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await monitoringApi.queryInfraLogs({
          group,
          stream: stream || undefined,
          keyword: keyword.trim() || undefined,
          level: level || undefined,
          nextToken,
          limit: 50,
        });
        setData(res);
        setEvents((prev) => (nextToken ? [...prev, ...res.data.events] : res.data.events));
      } catch (err: unknown) {
        const e = err as { response?: { data?: { message?: string } } };
        setError(e?.response?.data?.message || 'Không thể truy vấn CloudWatch Logs.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [group, stream, keyword, level]
  );

  useEffect(() => {
    void Promise.resolve().then(() => runQuery());
  }, [group, level, runQuery]);

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">Nhật ký hệ thống (CloudWatch Logs)</h3>
        {data && (
          <StatusPill
            label={
              data.sourceStatus === 'OK'
                ? `Đã kết nối · ${data.data.logGroupName}`
                : data.sourceStatus === 'UNCONFIGURED'
                  ? 'Chưa kết nối AWS (Cục bộ)'
                  : 'Nhật ký AWS tạm gián đoạn'
            }
            tone={
              data.sourceStatus === 'OK'
                ? 'success'
                : data.sourceStatus === 'UNCONFIGURED'
                  ? 'neutral'
                  : 'warning'
            }
          />
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <select
          aria-label="Chọn nhóm nhật ký"
          value={group}
          onChange={(e) => {
            setStream('');
            setGroup(e.target.value as 'prod-app' | 'staging-app' | 'nginx');
          }}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
        >
          <option value="prod-app">Môi trường Production (/car-service/prod/app)</option>
          <option value="staging-app">Môi trường Staging (/car-service/staging/app)</option>
          <option value="nginx">Máy chủ Nginx (/car-service/nginx)</option>
        </select>

        <select
          aria-label="Chọn luồng nhật ký"
          value={stream}
          onChange={(e) => setStream(e.target.value)}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
        >
          <option value="">Tất cả luồng nhật ký</option>
          {data?.data.streams.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Mức độ nhật ký"
          value={level}
          onChange={(e) => setLevel(e.target.value as 'INFO' | 'WARN' | 'ERROR' | '')}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
        >
          <option value="">Tất cả mức độ</option>
          <option value="ERROR">Lỗi</option>
          <option value="WARN">Cảnh báo</option>
          <option value="INFO">Thông tin</option>
        </select>

        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void runQuery();
          }}
          placeholder="Từ khóa / Mã yêu cầu..."
          className="h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900"
        />

        <button
          type="button"
          onClick={() => void runQuery()}
          disabled={loading}
          className="h-10 px-4 rounded-xl bg-[#0050cd] text-white text-xs font-semibold hover:bg-[#003ea1] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loading ? 'Đang truy vấn...' : 'Truy vấn nhật ký'}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : data?.sourceStatus === 'UNCONFIGURED' ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
          {data.reason || 'Chưa kết nối AWS CloudWatch Logs trong môi trường phát triển cục bộ.'}
        </div>
      ) : loading ? (
        <div className="space-y-2 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          Không có dòng nhật ký nào trong 1 giờ qua khớp bộ lọc.
        </div>
      ) : (
        <div className="space-y-2">
          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {events.map((ev) => {
              const isExpanded = expandedId === ev.eventId;
              return (
                <div key={ev.eventId} className="p-2.5 hover:bg-slate-50/70 text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : ev.eventId)}
                    className="w-full text-left flex flex-col sm:flex-row sm:items-center gap-2"
                  >
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      {new Date(ev.timestamp).toLocaleTimeString('vi-VN')}
                    </span>
                    <StatusPill label={formatLogLevel(ev.level)} tone={levelTone(ev.level)} />
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                      {ev.service}
                    </span>
                    <span className="font-mono text-[11px] text-slate-800 truncate flex-1">
                      {ev.message}
                    </span>
                  </button>
                  {isExpanded && (
                    <pre className="mt-2 p-2.5 rounded-lg bg-slate-950 text-slate-100 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-all">
                      {ev.rawLine}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>

          {data?.data.nextToken && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => void runQuery(data.data.nextToken!)}
                disabled={loadingMore}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {loadingMore ? 'Đang tải thêm...' : 'Tải thêm nhật ký'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import React from 'react';
import StatusPill from '@/components/shared/StatusPill';
import MonitoringShell from '@/components/admin/monitoring/MonitoringShell';
import {
  formatRedisMode,
  formatRedisStatus,
  formatStorageProvider,
} from '@/components/admin/monitoring/monitoring-labels';
import { monitoringApi } from '@/lib/api/monitoring.api';
import { useMonitoringPoll } from '@/hooks/useMonitoringPoll';

export default function IntegrationsMonitoringPage() {
  const { data, loading, refreshing, error, lastUpdatedAt, isStale, refetch } =
    useMonitoringPoll((signal) => monitoringApi.getIntegrations(signal), 30_000);

  const db = data?.database;
  const ext = data?.externalServices;
  const aiWorkflows = ext?.ai?.workflows ? Object.entries(ext.ai.workflows) : [];

  return (
    <MonitoringShell
      lastUpdatedAt={lastUpdatedAt}
      isRefreshing={refreshing}
      isStale={isStale}
      pollIntervalSec={30}
      onRefresh={refetch}
    >
      {error && !data ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error}
        </div>
      ) : loading && !data ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-44 rounded-2xl bg-white border border-slate-200" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        </div>
      ) : data && db && ext ? (
        <div className="space-y-6">
          {/* Database Application Monitoring */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Giám sát Cơ sở dữ liệu (Prisma ORM &amp; MySQL)
              </h2>
              <StatusPill
                label={db.connected ? 'Đã kết nối' : 'Mất kết nối'}
                tone={db.connected ? 'success' : 'danger'}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5">
                <div className="text-xs text-slate-500">Luồng kết nối MySQL</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
                  {db.threadsConnected ?? '—'} / {db.maxUsedConnections ?? '—'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5">
                <div className="text-xs text-slate-500">Tổng truy vấn</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
                  {db.totalQueries}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5">
                <div className="text-xs text-slate-500">TB / P95 SQL</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
                  {db.avgQueryMs} / {db.p95QueryMs}ms
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5">
                <div className="text-xs text-slate-500">Truy vấn chậm (&gt;300ms)</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-amber-600 mt-1">
                  {db.slowQueriesCount}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5">
                <div className="text-xs text-slate-500">Truy vấn lỗi</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-rose-600 mt-1">
                  {db.failedQueriesCount}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5">
                <div className="text-xs text-slate-500">Độ trễ kiểm tra</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
                  {db.probeLatencyMs ?? '—'}ms
                </div>
              </div>
            </div>

            {db.slowQueries.length > 0 ? (
              <div className="rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Thời gian</th>
                      <th className="px-4 py-3">Bảng dữ liệu</th>
                      <th className="px-4 py-3">Thao tác</th>
                      <th className="px-4 py-3 text-right">Thời lượng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    {db.slowQueries.map((q: { timestamp: string; model: string; operation: string; durationMs?: number }, i: number) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-500">
                          {new Date(q.timestamp).toLocaleTimeString('vi-VN')}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{q.model}</td>
                        <td className="px-4 py-3 text-slate-700">{q.operation}</td>
                        <td className="px-4 py-3 text-right font-bold text-amber-700">
                          {q.durationMs}ms
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Chưa phát hiện truy vấn chậm (&gt;300ms) nào.
              </p>
            )}
          </div>

          {/* 6 External Services Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Redis */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Bộ nhớ đệm Redis</h3>
                <StatusPill
                  label={formatRedisStatus(ext.redis.status)}
                  tone={ext.redis.status === 'up' ? 'success' : 'warning'}
                />
              </div>
              <p className="text-xs text-slate-600">Chế độ: {formatRedisMode(ext.redis.mode)}</p>
              <p className="text-xs text-slate-600">
                Độ trễ Ping:{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {ext.redis.latencyMs !== null ? `${ext.redis.latencyMs}ms` : 'Không có'}
                </span>
              </p>
            </div>

            {/* Socket.IO */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Kết nối thời gian thực (Socket.IO)</h3>
                <StatusPill
                  label={ext.socketio.status === 'up' ? 'Hoạt động' : 'Ngừng hoạt động'}
                  tone={ext.socketio.status === 'up' ? 'success' : 'danger'}
                />
              </div>
              <p className="text-xs text-slate-500">Thiết bị đang kết nối</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                {ext.socketio.connectedClients}
              </p>
            </div>

            {/* SePay */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Cổng thanh toán SePay (IPN)</h3>
                <StatusPill
                  label={ext.sepay.status === 'up' ? 'Đã cấu hình' : 'Suy giảm'}
                  tone={ext.sepay.status === 'up' ? 'success' : 'warning'}
                />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  Thành công:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.sepay.successCount}</span>{' '}
                  · Lỗi:{' '}
                  <span className="font-mono tabular-nums font-semibold text-rose-600">{ext.sepay.failureCount}</span>
                </div>
                <div>
                  Độ trễ TB:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.sepay.avgLatencyMs}ms</span>
                </div>
              </div>
            </div>

            {/* Email */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Dịch vụ Email ({ext.email.provider})</h3>
                <StatusPill
                  label={ext.email.status === 'up' ? 'Sẵn sàng' : 'Suy giảm'}
                  tone={ext.email.status === 'up' ? 'success' : 'warning'}
                />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  Đã gửi:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.email.successCount}</span>{' '}
                  · Thất bại:{' '}
                  <span className="font-mono tabular-nums font-semibold text-rose-600">{ext.email.failureCount}</span>
                </div>
                <div>
                  Độ trễ TB:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.email.avgLatencyMs}ms</span>
                </div>
              </div>
            </div>

            {/* File Storage */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Lưu trữ tệp ({formatStorageProvider(ext.storage.provider)})
                </h3>
                <StatusPill
                  label={ext.storage.status === 'up' ? 'Sẵn sàng' : 'Suy giảm'}
                  tone={ext.storage.status === 'up' ? 'success' : 'warning'}
                />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  Tải lên thành công:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.storage.successCount}</span>{' '}
                  · Lỗi:{' '}
                  <span className="font-mono tabular-nums font-semibold text-rose-600">{ext.storage.failureCount}</span>
                </div>
                <div>
                  Độ trễ TB:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.storage.avgLatencyMs}ms</span>
                </div>
              </div>
            </div>

            {/* AI Service Summary */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Trí tuệ nhân tạo (Google Gemini AI)</h3>
                <StatusPill
                  label={ext.ai.status === 'up' ? 'Sẵn sàng' : 'Suy giảm'}
                  tone={ext.ai.status === 'up' ? 'success' : 'warning'}
                />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  Đang xử lý đồng thời:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{ext.ai.inFlightRequests ?? 0}</span>
                </div>
                <div>
                  Luồng AI đang theo dõi:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{aiWorkflows.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* AI Telemetry Breakdown */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Thống kê chi tiết dịch vụ AI
              </h3>
            </div>
            {aiWorkflows.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                Chưa có lượt gọi AI nào được ghi nhận từ khi khởi động máy chủ.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Luồng xử lý AI</th>
                      <th className="px-4 py-3 text-right">Lượt gọi</th>
                      <th className="px-4 py-3 text-right">Tỷ lệ trúng đệm</th>
                      <th className="px-4 py-3 text-right">Lỗi / Quá hạn</th>
                      <th className="px-4 py-3 text-right">TB / P95</th>
                      <th className="px-4 py-3 text-right">Ước tính chi phí (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    {(aiWorkflows as [string, {
                      totalRequests?: number;
                      cacheHitRate?: number;
                      errorCount?: number;
                      timeoutCount?: number;
                      latency?: { avgMs?: number; p95Ms?: number };
                      totalEstimatedCostUsd?: number;
                    }][]).map(([wfName, stats]) => (
                      <tr key={wfName} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-900">{wfName}</td>
                        <td className="px-4 py-3 text-right">{stats.totalRequests}</td>
                        <td className="px-4 py-3 text-right">{stats.cacheHitRate}%</td>
                        <td className="px-4 py-3 text-right text-rose-600">
                          {stats.errorCount} / {stats.timeoutCount ?? 0}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {stats.latency?.avgMs ?? 0}ms / {stats.latency?.p95Ms ?? 0}ms
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                          ${stats.totalEstimatedCostUsd}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </MonitoringShell>
  );
}

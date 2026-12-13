'use client';

import React, { useState } from 'react';
import StatusPill from '@/components/shared/StatusPill';
import MonitoringShell from '@/components/admin/monitoring/MonitoringShell';
import { MonitoringLineChart, ThresholdBar } from '@/components/admin/monitoring/MonitoringCharts';
import { MONITORING_TILE_THEMES } from '@/components/admin/monitoring/monitoring-labels';
import { monitoringApi } from '@/lib/api/monitoring.api';
import { useMonitoringPoll } from '@/hooks/useMonitoringPoll';

export default function ApplicationApiMonitoringPage() {
  const [sortBy, setSortBy] = useState<'p95' | 'errorRate' | 'count'>('p95');

  const appPoll = useMonitoringPoll(
    (signal) => monitoringApi.getApplicationHealth(15, signal),
    30_000
  );
  const apiPoll = useMonitoringPoll(
    (signal) => monitoringApi.getApiPerformance(60, sortBy, signal),
    30_000
  );

  const appData = appPoll.data;
  const apiData = apiPoll.data;

  return (
    <MonitoringShell
      lastUpdatedAt={apiPoll.lastUpdatedAt || appPoll.lastUpdatedAt}
      isRefreshing={appPoll.refreshing || apiPoll.refreshing}
      isStale={appPoll.isStale || apiPoll.isStale}
      pollIntervalSec={30}
      onRefresh={() => {
        appPoll.refetch();
        apiPoll.refetch();
      }}
    >
      <div className="space-y-6">
        {/* Node.js Runtime & Health */}
        {appData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Môi trường chạy Node.js</h2>
                <StatusPill
                  label={appData.health?.status === 'ok' ? 'Ổn định' : 'Cảnh báo'}
                  tone={appData.health?.status === 'ok' ? 'success' : 'warning'}
                />
              </div>
              <ThresholdBar
                label={`Bộ nhớ Heap (${appData.runtime.memory.heapUsedMb}/${appData.runtime.memory.heapLimitMb} MB)`}
                value={appData.runtime.memory.heapUsedPercent}
                max={100}
              />
              <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Bộ nhớ RSS</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                    {appData.runtime.memory.rssMb} MB
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Event Loop P95 / Tải</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                    {appData.runtime.eventLoop.p95Ms}ms · {appData.runtime.eventLoop.utilizationPercent}%
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">CPU tiến trình</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                    {appData.runtime.processCpuPercent}%
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Lỗi ứng dụng / Chưa xử lý</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-rose-600 mt-0.5">
                    {appData.runtime.errors.totalAppErrors} / {appData.runtime.errors.unhandledRejectionsCount}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              <MonitoringLineChart
                title="Mức sử dụng bộ nhớ Heap (15 phút)"
                unit=" MB"
                currentValue={appData.runtime.memory.heapUsedMb}
                threshold={Math.round(appData.runtime.memory.heapLimitMb * 0.85)}
                datapoints={appData.runtime.series.map((s: { timestamp: string; heapUsedMb: number }) => ({
                  timestamp: s.timestamp,
                  value: s.heapUsedMb,
                }))}
                color="#0c2340"
              />
              <MonitoringLineChart
                title="Độ trễ Event Loop P95 (15 phút)"
                unit="ms"
                currentValue={appData.runtime.eventLoop.p95Ms}
                threshold={250}
                datapoints={appData.runtime.series.map((s: { timestamp: string; eventLoopP95Ms: number }) => ({
                  timestamp: s.timestamp,
                  value: s.eventLoopP95Ms,
                }))}
                color="#0050cd"
              />
            </div>
          </div>
        )}

        {/* API Performance Summary & Charts */}
        {apiData && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {[
                { label: 'Tổng yêu cầu (1 giờ)', val: apiData.summary.totalRequests, theme: MONITORING_TILE_THEMES.navy },
                { label: 'Tốc độ TB (RPS)', val: `${apiData.summary.rps}/giây`, theme: MONITORING_TILE_THEMES.cobalt },
                { label: 'Độ trễ P50', val: `${apiData.summary.p50Ms}ms`, theme: MONITORING_TILE_THEMES.slate },
                { label: 'Độ trễ P95', val: `${apiData.summary.p95Ms}ms`, theme: MONITORING_TILE_THEMES.obsidian },
                { label: 'Độ trễ P99', val: `${apiData.summary.p99Ms}ms`, theme: MONITORING_TILE_THEMES.indigo },
                {
                  label: 'Tỷ lệ lỗi 5xx',
                  val: `${apiData.summary.errorRatePercent}%`,
                  theme: {
                    container: 'bg-white text-rose-600 border border-rose-200 shadow-xs',
                    label: 'text-slate-600',
                  },
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={`rounded-2xl p-4 min-h-[112px] flex flex-col justify-between ${kpi.theme.container}`}
                >
                  <div className={`text-xs font-semibold tracking-wide ${kpi.theme.label}`}>{kpi.label}</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums tracking-tight mt-2">
                    {kpi.val}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MonitoringLineChart
                title="Thời gian phản hồi API P95 (60 phút)"
                unit="ms"
                currentValue={apiData.summary.p95Ms}
                threshold={2000}
                datapoints={apiData.series.map((s: { timestamp: string; p95Ms: number }) => ({
                  timestamp: s.timestamp,
                  value: s.p95Ms,
                }))}
              />
              <MonitoringLineChart
                title="Lưu lượng yêu cầu HTTP / phút (60 phút)"
                currentValue={apiData.series[apiData.series.length - 1]?.total ?? 0}
                datapoints={apiData.series.map((s: { timestamp: string; total: number }) => ({
                  timestamp: s.timestamp,
                  value: s.total,
                }))}
                color="#059669"
              />
            </div>

            {/* Endpoints Table */}
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Hiệu suất theo đường dẫn API
                </h3>
                <select
                  aria-label="Sắp xếp đường dẫn API"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'p95' | 'errorRate' | 'count')}
                  className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white"
                >
                  <option value="p95">Chậm nhất (P95)</option>
                  <option value="errorRate">Tỷ lệ lỗi cao nhất</option>
                  <option value="count">Lưu lượng cao nhất</option>
                </select>
              </div>

              {apiData.topEndpoints.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Chưa ghi nhận lưu lượng API nào trong cửa sổ 60 phút.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Đường dẫn API</th>
                        <th className="px-4 py-3 text-center">Nhóm</th>
                        <th className="px-4 py-3 text-right">Lượt gọi</th>
                        <th className="px-4 py-3 text-right">Trung bình</th>
                        <th className="px-4 py-3 text-right">P95</th>
                        <th className="px-4 py-3 text-right">Lỗi 5xx</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {apiData.topEndpoints.map((ep: { method: string; route: string; category?: string; count: number; avgMs: number; p95Ms: number; errorCount: number; errorRatePercent: number }) => (
                        <tr key={`${ep.method}-${ep.route}`} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-xs text-slate-900">
                            <span className="font-bold text-[#0050cd] mr-2">{ep.method}</span>
                            {ep.route}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <StatusPill
                              label={ep.category === 'AI_HEAVY' ? 'AI / Tác vụ nặng' : 'Tác vụ thường'}
                              tone={ep.category === 'AI_HEAVY' ? 'purple' : 'neutral'}
                            />
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {ep.count}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {ep.avgMs}ms
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                            {ep.p95Ms}ms
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-600">
                            {ep.errorCount} ({ep.errorRatePercent}%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Slow Requests Breakdown */}
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900">
                  Phân tích yêu cầu chậm
                </h3>
              </div>
              {apiData.slowRequests.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Không có yêu cầu nào vượt ngưỡng chậm kể từ khi khởi động.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Thời gian</th>
                        <th className="px-4 py-3">Đường dẫn API</th>
                        <th className="px-4 py-3 text-right">Tổng</th>
                        <th className="px-4 py-3 text-right">Ứng dụng</th>
                        <th className="px-4 py-3 text-right">CSDL (Truy vấn)</th>
                        <th className="px-4 py-3 text-right">Dịch vụ ngoài</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {apiData.slowRequests.map((s: { requestId: string; timestamp: string; method: string; route: string; totalMs: number; appMs?: number; dbMs?: number; dbQueryCount?: number; externalMs?: number }, i: number) => (
                        <tr key={`${s.requestId}-${i}`}>
                          <td className="px-4 py-2 text-slate-500">
                            {new Date(s.timestamp).toLocaleTimeString('vi-VN')}
                          </td>
                          <td className="px-4 py-2 text-slate-900">
                            {s.method} {s.route}
                          </td>
                          <td className="px-4 py-2 text-right font-bold text-rose-600">
                            {s.totalMs}ms
                          </td>
                          <td className="px-4 py-2 text-right">{s.appMs}ms</td>
                          <td className="px-4 py-2 text-right">
                            {s.dbMs}ms ({s.dbQueryCount})
                          </td>
                          <td className="px-4 py-2 text-right">{s.externalMs}ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </MonitoringShell>
  );
}

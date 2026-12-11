'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import StatusPill from '@/components/shared/StatusPill';
import MonitoringShell from '@/components/admin/monitoring/MonitoringShell';
import {
  formatAlarmState,
  formatAvailabilityStatus,
  formatComponentName,
  MONITORING_TILE_THEMES,
} from '@/components/admin/monitoring/monitoring-labels';
import { monitoringApi } from '@/lib/api/monitoring.api';
import { useMonitoringPoll } from '@/hooks/useMonitoringPoll';

export default function SecurityAlertsMonitoringPage() {
  const [alarmStatusFilter, setAlarmStatusFilter] = useState<'ALL' | 'ALARM' | 'OK'>('ALL');

  const secPoll = useMonitoringPoll(
    (signal) => monitoringApi.getSecurityAvailability(signal),
    30_000
  );
  const alertPoll = useMonitoringPoll(
    (signal) => monitoringApi.getAlerts(alarmStatusFilter, signal),
    60_000
  );

  const sec = secPoll.data;
  const alerts = alertPoll.data;

  return (
    <MonitoringShell
      lastUpdatedAt={secPoll.lastUpdatedAt || alertPoll.lastUpdatedAt}
      isRefreshing={secPoll.refreshing || alertPoll.refreshing}
      isStale={secPoll.isStale || alertPoll.isStale}
      pollIntervalSec={30}
      onRefresh={() => {
        secPoll.refetch();
        alertPoll.refetch();
      }}
    >
      <div className="space-y-6">
        {/* Top 4-Card Bento KPI Strip */}
        {(sec || alerts) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                theme: MONITORING_TILE_THEMES.navy,
                label: 'Đăng nhập lỗi (24 giờ)',
                value: sec?.auditSummary24h.loginFailed24h ?? 0,
              },
              {
                theme: MONITORING_TILE_THEMES.cobalt,
                label: 'Từ chối quyền 403 (24 giờ)',
                value: sec?.auditSummary24h.accessDenied24h ?? 0,
              },
              {
                theme: MONITORING_TILE_THEMES.obsidian,
                label: 'Tỷ lệ sẵn sàng 24 giờ',
                value: `${sec?.availability.uptimePercent24h ?? 100}%`,
              },
              {
                theme: MONITORING_TILE_THEMES.indigo,
                label: 'Cảnh báo AWS đang kích hoạt',
                value: alerts?.awsAlarms.alarms.filter((a: { stateValue: string }) => a.stateValue === 'ALARM').length ?? 0,
              },
            ].map((tile) => (
              <div
                key={tile.label}
                className={`rounded-2xl p-5 min-h-[124px] flex flex-col justify-between ${tile.theme.container}`}
              >
                <span className={`text-xs font-semibold tracking-wide ${tile.theme.label}`}>
                  {tile.label}
                </span>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums tracking-tight mt-2">
                  {tile.value}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Security Spikes + Availability */}
        {sec && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Giám sát Tín hiệu Bảo mật
                </h2>
                <Link
                  href="/audit-logs?module=AUTH&status=FAILURE"
                  className="text-xs font-semibold text-[#0050cd] hover:underline whitespace-nowrap shrink-0"
                >
                  Tra cứu nhật ký hệ thống →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5 flex flex-col justify-between">
                  <div className="text-xs text-slate-500">Đăng nhập lỗi (24 giờ)</div>
                  <div className="text-xl font-extrabold font-mono tabular-nums text-rose-600 mt-1.5">
                    {sec.auditSummary24h.loginFailed24h}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5 flex flex-col justify-between">
                  <div className="text-xs text-slate-500">Từ chối quyền 403</div>
                  <div className="text-xl font-extrabold font-mono tabular-nums text-amber-600 mt-1.5">
                    {sec.auditSummary24h.accessDenied24h}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5 flex flex-col justify-between">
                  <div className="text-xs text-slate-500">Lỗi 401 (15 phút)</div>
                  <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1.5">
                    {sec.spikes.last15m401}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3.5 flex flex-col justify-between">
                  <div className="text-xs text-slate-500">Đột biến 4xx (5 phút)</div>
                  <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-1.5">
                    {sec.spikes.last5m4xx}
                  </div>
                </div>
              </div>

              {sec.spikes.suspiciousIps.length > 0 && (
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Địa chỉ IP</th>
                        <th className="px-4 py-3 text-right">401</th>
                        <th className="px-4 py-3 text-right">403</th>
                        <th className="px-4 py-3 text-right">429</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-xs">
                      {sec.spikes.suspiciousIps.map((row: { ip: string; count401: number; count403: number; count429: number }) => (
                        <tr key={row.ip} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 text-slate-900">{row.ip}</td>
                          <td className="px-4 py-2.5 text-right">{row.count401}</td>
                          <td className="px-4 py-2.5 text-right">{row.count403}</td>
                          <td className="px-4 py-2.5 text-right text-rose-600">{row.count429}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Synthetic & Component Availability */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Tính sẵn sàng hệ thống
                </h2>
                <span className="text-sm font-bold text-emerald-700 whitespace-nowrap">
                  <span className="font-mono tabular-nums">{sec.availability.uptimePercent24h}%</span>{' '}
                  Sẵn sàng
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {(Object.entries(sec.componentAvailability) as [string, string][]).map(([comp, st]) => (
                  <div
                    key={comp}
                    className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <span className="font-medium text-slate-700 truncate">
                      {formatComponentName(comp)}
                    </span>
                    <div className="shrink-0">
                      <StatusPill
                        label={formatAvailabilityStatus(st)}
                        tone={st === 'UP' ? 'success' : st === 'DEGRADED' ? 'warning' : 'danger'}
                      />
                    </div>
                  </div>
                ))}

                {sec.availability.history.length > 0 && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2 flex flex-col justify-center gap-1.5">
                    <div className="text-[11px] font-medium text-slate-600">
                      Chuỗi kiểm tra gần nhất ({sec.availability.sampleCount} mẫu)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {sec.availability.history.map((pt: { timestamp: string; overall: string; latencyMs: number }, idx: number) => (
                        <span
                          key={idx}
                          title={`${new Date(pt.timestamp).toLocaleTimeString('vi-VN')} - ${formatAvailabilityStatus(pt.overall)} (${pt.latencyMs}ms)`}
                          className={`w-2 h-4 rounded-xs ${
                            pt.overall === 'UP'
                              ? 'bg-emerald-500'
                              : pt.overall === 'DEGRADED'
                                ? 'bg-amber-400'
                                : 'bg-rose-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CloudWatch Alarms & History */}
        {alerts && (
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Cảnh báo hạ tầng AWS CloudWatch (Kênh SNS: {alerts.awsAlarms.snsTopic})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Lọc trạng thái cảnh báo"
                  value={alarmStatusFilter}
                  onChange={(e) => setAlarmStatusFilter(e.target.value as 'ALL' | 'ALARM' | 'OK')}
                  className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="ALARM">Đang cảnh báo</option>
                  <option value="OK">Bình thường</option>
                </select>
              </div>
            </div>

            {alerts.awsAlarms.sourceStatus !== 'OK' ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
                {alerts.awsAlarms.reason || 'Chưa kết nối AWS CloudWatch Alarms trong môi trường cục bộ.'}
              </div>
            ) : alerts.awsAlarms.alarms.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 text-center">
                Không có cảnh báo nào khớp bộ lọc.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Tên cảnh báo</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3">Chỉ số / Ngưỡng</th>
                      <th className="px-4 py-3">Kênh thông báo</th>
                      <th className="px-4 py-3">Cập nhật</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {alerts.awsAlarms.alarms.map((a: { alarmName: string; stateValue: string; metricName: string; threshold: number; snsTopicConnected: boolean; stateUpdatedTimestamp?: string }) => (
                      <tr key={a.alarmName} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                          {a.alarmName}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill
                            label={formatAlarmState(a.stateValue)}
                            tone={
                              a.stateValue === 'OK'
                                ? 'success'
                                : a.stateValue === 'ALARM'
                                  ? 'danger'
                                  : 'warning'
                            }
                          />
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {a.metricName} ({a.threshold})
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill
                            label={a.snsTopicConnected ? 'Email SNS' : 'Chưa gắn'}
                            tone={a.snsTopicConnected ? 'primary' : 'neutral'}
                          />
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {a.stateUpdatedTimestamp
                            ? new Date(a.stateUpdatedTimestamp).toLocaleString('vi-VN')
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Internal In-App Alerts */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Cảnh báo Ứng dụng &amp; Nghiệp vụ gần đây
              </h3>
              {alerts.internalAlerts.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có cảnh báo nội bộ nào được phát sinh.</p>
              ) : (
                <div className="space-y-1.5">
                  {alerts.internalAlerts.slice(0, 8).map((n: { id: number; title: string; message: string; createdAt: string }) => (
                    <div
                      key={n.id}
                      className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">{n.title}</div>
                        <div className="text-slate-600 text-[11px] truncate">{n.message}</div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        {new Date(n.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </MonitoringShell>
  );
}

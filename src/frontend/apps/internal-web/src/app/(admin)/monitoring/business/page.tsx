'use client';

import React from 'react';
import Link from 'next/link';
import StatusPill from '@/components/shared/StatusPill';
import MonitoringShell from '@/components/admin/monitoring/MonitoringShell';
import {
  formatBusinessSeverity,
  MONITORING_TILE_THEMES,
} from '@/components/admin/monitoring/monitoring-labels';
import { monitoringApi } from '@/lib/api/monitoring.api';
import { useMonitoringPoll } from '@/hooks/useMonitoringPoll';

export default function BusinessMonitoringPage() {
  const { data, loading, refreshing, error, lastUpdatedAt, isStale, refetch } =
    useMonitoringPoll((signal) => monitoringApi.getBusinessHealth(signal), 60_000);

  return (
    <MonitoringShell
      lastUpdatedAt={lastUpdatedAt}
      isRefreshing={refreshing}
      isStale={isStale}
      pollIntervalSec={60}
      onRefresh={refetch}
    >
      {error && !data ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error}
        </div>
      ) : loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Top 4-Card Bento KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                theme: MONITORING_TILE_THEMES.navy,
                label: 'Nhóm quy trình theo dõi',
                value: data.groups.length,
              },
              {
                theme: MONITORING_TILE_THEMES.cobalt,
                label: 'Nhóm vận hành ổn định',
                value: data.groups.filter((g: { severity: string }) => g.severity === 'OK').length,
              },
              {
                theme: MONITORING_TILE_THEMES.obsidian,
                label: 'Cảnh báo tồn đọng',
                value: data.warningCount,
              },
              {
                theme:
                  data.criticalCount > 0
                    ? {
                        container: 'bg-rose-600 text-white shadow-md',
                        label: 'text-rose-100',
                      }
                    : MONITORING_TILE_THEMES.indigo,
                label: 'Sự cố nghiêm trọng',
                value: data.criticalCount,
              },
            ].map((tile) => (
              <div
                key={tile.label}
                className={`rounded-2xl p-5 min-h-[112px] flex flex-col justify-between ${tile.theme.container}`}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.groups.map((grp: { key: string; title: string; severity: string; actionHref: string; actionLabel: string; metrics: { label: string; count: number; threshold: number }[] }) => (
              <div
                key={grp.key}
                className={`rounded-2xl bg-white border p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4 ${
                  grp.severity === 'CRITICAL'
                    ? 'border-rose-200'
                    : grp.severity === 'WARNING'
                      ? 'border-amber-200'
                      : 'border-slate-200/90'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{grp.title}</h3>
                    <StatusPill
                      label={formatBusinessSeverity(grp.severity)}
                      tone={
                        grp.severity === 'CRITICAL'
                          ? 'danger'
                          : grp.severity === 'WARNING'
                            ? 'warning'
                            : 'success'
                      }
                    />
                  </div>

                  <div className="space-y-2.5">
                    {grp.metrics.map((m: { label: string; count: number; threshold: number }) => {
                      const exceeded = m.count > m.threshold;
                      const hasPending = !exceeded && m.count > 0;
                      return (
                        <div
                          key={m.label}
                          className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                            exceeded
                              ? 'bg-rose-50/80 border-rose-200/80'
                              : hasPending
                                ? 'bg-amber-50/60 border-amber-200/70'
                                : 'bg-slate-50/80 border-slate-200/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-800">{m.label}</div>
                          </div>
                          <span
                            className={`text-2xl font-extrabold font-mono tabular-nums shrink-0 ${
                              exceeded
                                ? 'text-rose-600'
                                : hasPending
                                  ? 'text-amber-700'
                                  : 'text-slate-900'
                            }`}
                          >
                            {m.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1 flex justify-end">
                  <Link
                    href={grp.actionHref}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0050cd]/10 text-[#0050cd] hover:bg-[#0050cd] hover:text-white text-xs font-semibold transition-colors"
                  >
                    {grp.actionLabel} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </MonitoringShell>
  );
}

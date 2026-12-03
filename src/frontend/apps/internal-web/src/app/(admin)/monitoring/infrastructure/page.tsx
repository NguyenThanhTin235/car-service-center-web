'use client';

import React, { useState } from 'react';
import StatusPill from '@/components/shared/StatusPill';
import MonitoringShell from '@/components/admin/monitoring/MonitoringShell';
import { MonitoringLineChart, ThresholdBar } from '@/components/admin/monitoring/MonitoringCharts';
import CloudWatchLogViewer from '@/components/admin/monitoring/CloudWatchLogViewer';
import {
  formatBudgetAlertState,
  MONITORING_TILE_THEMES,
} from '@/components/admin/monitoring/monitoring-labels';
import { monitoringApi } from '@/lib/api/monitoring.api';
import { useMonitoringPoll } from '@/hooks/useMonitoringPoll';

const RANGE_LABELS: Record<'1h' | '6h' | '24h' | '7d', string> = {
  '1h': '1 giờ',
  '6h': '6 giờ',
  '24h': '24 giờ',
  '7d': '7 ngày',
};

export default function InfrastructureMonitoringPage() {
  const [range, setRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');

  const {
    data: metricsRes,
    loading,
    refreshing,
    lastUpdatedAt,
    isStale,
    refetch,
  } = useMonitoringPoll((signal) => monitoringApi.getInfraMetrics(range, signal), 60_000);

  const { data: costRes, refetch: refetchCost } = useMonitoringPoll(
    (signal) => monitoringApi.getInfraCost(signal),
    300_000
  );

  const ec2 = metricsRes?.data?.ec2;
  const rds = metricsRes?.data?.rds;

  return (
    <MonitoringShell
      lastUpdatedAt={lastUpdatedAt}
      isRefreshing={refreshing}
      isStale={isStale}
      pollIntervalSec={60}
      onRefresh={() => {
        refetch();
        refetchCost();
      }}
    >
      <div className="space-y-6">
        {/* Shared Host Notice & Range Selector */}
        <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPill
              label={
                metricsRes?.sourceStatus === 'OK'
                  ? 'Đã kết nối AWS CloudWatch'
                  : metricsRes?.sourceStatus === 'UNCONFIGURED'
                    ? 'Môi trường cục bộ (Chưa kết nối AWS)'
                    : 'AWS CloudWatch tạm gián đoạn'
              }
              tone={
                metricsRes?.sourceStatus === 'OK'
                  ? 'success'
                  : metricsRes?.sourceStatus === 'UNCONFIGURED'
                    ? 'neutral'
                    : 'warning'
              }
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(['1h', '6h', '24h', '7d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-[#0050cd] text-white border-[#0050cd]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {RANGE_LABELS[r]}
              </button>
            ))}
          </div>
        </div>

        {/* Bento KPI Summary Strip when connected */}
        {metricsRes?.sourceStatus === 'OK' && (ec2 || rds) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                theme: MONITORING_TILE_THEMES.navy,
                label: 'CPU máy chủ EC2',
                value: ec2?.cpuUtilization.current !== null && ec2?.cpuUtilization.current !== undefined ? `${ec2.cpuUtilization.current}%` : '—',
              },
              {
                theme: MONITORING_TILE_THEMES.cobalt,
                label: 'RAM máy chủ EC2',
                value: ec2?.memoryUsedPercent.current !== null && ec2?.memoryUsedPercent.current !== undefined ? `${ec2.memoryUsedPercent.current}%` : '—',
              },
              {
                theme: MONITORING_TILE_THEMES.obsidian,
                label: 'Ổ đĩa EC2 (/)',
                value: ec2?.diskUsedPercent.current !== null && ec2?.diskUsedPercent.current !== undefined ? `${ec2.diskUsedPercent.current}%` : '—',
              },
              {
                theme: MONITORING_TILE_THEMES.indigo,
                label: 'CPU cơ sở dữ liệu RDS',
                value: rds?.cpuUtilization.current !== null && rds?.cpuUtilization.current !== undefined ? `${rds.cpuUtilization.current}%` : '—',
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
        )}

        {/* AWS Budget Card */}
        <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Ngân sách AWS hàng tháng
              {costRes?.data?.limitUsd ? ` ($${costRes.data.limitUsd}/tháng)` : ''}
            </h2>
            <StatusPill
              label={costRes?.sourceStatus === 'OK' ? formatBudgetAlertState(costRes.data?.alertState || 'OK') : 'Chưa kết nối AWS'}
              tone={
                costRes?.sourceStatus === 'OK'
                  ? costRes.data?.alertState?.startsWith('WARNING')
                    ? 'warning'
                    : 'success'
                  : 'neutral'
              }
            />
          </div>

          {costRes?.sourceStatus === 'OK' && costRes.data ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              <div>
                <div className="text-xs text-slate-500">Chi phí thực tế</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                  {costRes.data.actualUsd !== null ? `$${costRes.data.actualUsd}` : 'Chưa có'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Chi phí dự báo</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                  {costRes.data.forecastedUsd !== null
                    ? `$${costRes.data.forecastedUsd}`
                    : 'Đang chờ AWS tổng hợp'}
                </div>
              </div>
              <div className="md:col-span-2">
                <ThresholdBar
                  label={`Sử dụng ngân sách ($${costRes.data.limitUsd})`}
                  value={costRes.data.usedPercent}
                  max={100}
                  warnAt={80}
                  dangerAt={100}
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              {costRes?.reason || 'Chưa cấu hình AWS_ACCOUNT_ID để lấy dữ liệu ngân sách.'}
            </p>
          )}
        </div>

        {/* EC2 & RDS Charts */}
        {loading && !metricsRes ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-48 rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        ) : metricsRes?.sourceStatus !== 'OK' || !metricsRes.data ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
            {metricsRes?.reason || 'Chưa có dữ liệu chỉ số EC2 / RDS trên môi trường này.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ec2 && (
              <>
                <MonitoringLineChart
                  title="Mức sử dụng CPU máy chủ EC2"
                  unit="%"
                  currentValue={ec2.cpuUtilization.current}
                  min={ec2.cpuUtilization.min}
                  max={ec2.cpuUtilization.max}
                  avg={ec2.cpuUtilization.avg}
                  threshold={ec2.cpuUtilization.threshold}
                  datapoints={ec2.cpuUtilization.datapoints}
                />
                <MonitoringLineChart
                  title="Mức sử dụng RAM máy chủ EC2"
                  unit="%"
                  currentValue={ec2.memoryUsedPercent.current}
                  min={ec2.memoryUsedPercent.min}
                  max={ec2.memoryUsedPercent.max}
                  avg={ec2.memoryUsedPercent.avg}
                  threshold={ec2.memoryUsedPercent.threshold}
                  datapoints={ec2.memoryUsedPercent.datapoints}
                  color="#0c2340"
                />
                <MonitoringLineChart
                  title="Dung lượng ổ đĩa EC2 (/)"
                  unit="%"
                  currentValue={ec2.diskUsedPercent.current}
                  min={ec2.diskUsedPercent.min}
                  max={ec2.diskUsedPercent.max}
                  avg={ec2.diskUsedPercent.avg}
                  threshold={ec2.diskUsedPercent.threshold}
                  datapoints={ec2.diskUsedPercent.datapoints}
                  color="#059669"
                />
                <MonitoringLineChart
                  title="Mức sử dụng bộ nhớ Swap EC2"
                  unit="%"
                  currentValue={ec2.swapUsedPercent.current}
                  min={ec2.swapUsedPercent.min}
                  max={ec2.swapUsedPercent.max}
                  avg={ec2.swapUsedPercent.avg}
                  datapoints={ec2.swapUsedPercent.datapoints}
                  color="#b45309"
                />
              </>
            )}

            {rds && (
              <>
                <MonitoringLineChart
                  title="Mức sử dụng CPU cơ sở dữ liệu RDS"
                  unit="%"
                  currentValue={rds.cpuUtilization.current}
                  min={rds.cpuUtilization.min}
                  max={rds.cpuUtilization.max}
                  avg={rds.cpuUtilization.avg}
                  threshold={rds.cpuUtilization.threshold}
                  datapoints={rds.cpuUtilization.datapoints}
                  color="#4338ca"
                />
                <MonitoringLineChart
                  title="Số kết nối cơ sở dữ liệu RDS"
                  currentValue={rds.databaseConnections.current}
                  min={rds.databaseConnections.min}
                  max={rds.databaseConnections.max}
                  avg={rds.databaseConnections.avg}
                  datapoints={rds.databaseConnections.datapoints}
                  color="#0284c7"
                />
              </>
            )}
          </div>
        )}

        {/* CloudWatch Logs Viewer */}
        <CloudWatchLogViewer />
      </div>
    </MonitoringShell>
  );
}

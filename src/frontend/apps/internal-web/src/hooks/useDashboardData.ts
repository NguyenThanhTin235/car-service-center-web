'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/lib/axios';

export type DashboardPeriod = 'today' | '7days' | '30days' | 'this_month' | 'custom';
export type DashboardScope = 'my' | 'workshop';

export interface KPIMetric {
  key: string;
  label: string;
  value: number | string;
  prevValue?: number;
  format?: 'currency' | 'number' | 'percent';
  trendInverted?: boolean;
  unit?: string;
  meta?: Record<string, unknown>;
}

export interface DashboardData {
  portal: 'admin' | 'manager' | 'sa' | 'staff';
  period: {
    key: DashboardPeriod;
    startDate: string;
    endDate: string;
  };
  kpis: KPIMetric[];
  charts: {
    revenueTrend?: Array<{ label: string; value: number; [key: string]: unknown }>;
    distribution?: Array<{ category: string; count: number; [key: string]: unknown }>;
    stagePipeline?: Array<{ status: string; count: number; [key: string]: unknown }>;
    sourceBreakdown?: Array<{ sourceType: string; count: number; pct: number; [key: string]: unknown }>;
    rbacDistribution?: Array<{ role: string; count: number }>;
    trend?: Array<Record<string, unknown>>;
    summary?: {
      approvedQuotations: number;
      totalQuotations: number;
      pendingApprovalCount: number;
      handoverReadyCount: number;
      totalPeriodIntake: number;
      inInspectionCount: number;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  actionableList: Array<Record<string, unknown> & { id: number | string; status: string }>;
  financialSummary?: Record<string, unknown>;
  alerts?: { summary: Record<string, number>; items: Array<Record<string, unknown>> };
  workforce?: {
    technicians: Array<Record<string, unknown>>;
    advisors: Array<Record<string, unknown>>;
    unassignedJobsCount: number;
  };
  quality?: Record<string, unknown>;
  operationalMetrics?: {
    approvedQuotations?: number;
    totalQuotations?: number;
    pendingApprovalCount?: number;
    handoverReadyCount?: number;
    totalPeriodIntake?: number;
    inInspectionCount?: number;
    completedInPeriodCount?: number;
    avgCycleTimeHours?: number | null;
    [key: string]: unknown;
  };
}

interface UseDashboardDataOptions {
  portal: 'admin' | 'manager' | 'sa' | 'staff';
  initialPeriod?: DashboardPeriod;
  initialScope?: DashboardScope;
  autoRefreshInterval?: number; // milliseconds, default 60000 (60s)
}

export function useDashboardData({
  portal,
  initialPeriod = '7days',
  initialScope = 'my',
  autoRefreshInterval = 60000,
}: UseDashboardDataOptions) {
  const [period, setPeriod] = useState<DashboardPeriod>(initialPeriod);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [scope, setScope] = useState<DashboardScope>(initialScope);
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const abortRef = useRef<AbortController | null>(null);
  const hasDataRef = useRef<boolean>(false);

  const fetchData = useCallback(
    async (isBackground = false) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const customRangeValid =
        period !== 'custom' ||
        Boolean(customStartDate && customEndDate && customStartDate <= customEndDate);
      if (!customRangeValid) {
        hasDataRef.current = false;
        setData(null);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      try {
        if (!isBackground && !hasDataRef.current) setIsLoading(true);
        setIsRefreshing(true);
        setError(null);

        const params: Record<string, string> = { period };
        if (portal === 'staff' || portal === 'sa') params.scope = scope;
        if (period === 'custom') {
          params.start_date = customStartDate;
          params.end_date = customEndDate;
        }
        if (portal === 'manager' && includeCompleted) params.include_completed = 'true';
        const res = await api.get(`/api/dashboard/${portal}`, {
          params,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (res.data && res.data.success) {
          hasDataRef.current = true;
          setData(res.data.data);
          setLastUpdated(new Date());
        } else {
          setError(res.data?.message || 'Không thể lấy dữ liệu bảng điều khiển.');
        }
      } catch (err: unknown) {
        const e = err as { name?: string; code?: string; response?: { data?: { message?: string } }; message?: string };
        if (controller.signal.aborted || e?.name === 'AbortError' || e?.name === 'CanceledError' || e?.code === 'ERR_CANCELED') {
          return;
        }
        setError(e.response?.data?.message || e.message || 'Lỗi kết nối máy chủ.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [portal, period, scope, customStartDate, customEndDate, includeCompleted]
  );

  useEffect(() => {
    void Promise.resolve().then(() => fetchData());
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchData]);

  // Polling interval (chỉ poll khi tab đang hiển thị)
  useEffect(() => {
    if (autoRefreshInterval <= 0) return;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      fetchData(true);
    }, autoRefreshInterval);
    return () => clearInterval(interval);
  }, [fetchData, autoRefreshInterval]);

  const refetch = useCallback(() => {
    return fetchData(false);
  }, [fetchData]);

  return {
    period,
    setPeriod,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    includeCompleted,
    setIncludeCompleted,
    scope,
    setScope,
    data,
    isLoading,
    isRefreshing,
    error,
    lastUpdated,
    refetch,
  };
}

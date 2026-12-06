'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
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
  meta?: Record<string, any>;
}

export interface DashboardData {
  portal: 'admin' | 'manager' | 'sa' | 'staff';
  period: {
    key: DashboardPeriod;
    startDate: string;
    endDate: string;
  };
  kpis: KPIMetric[];
  charts: Record<string, any>;
  actionableList: any[];
  financialSummary?: Record<string, any>;
  alerts?: { summary: Record<string, number>; items: any[] };
  workforce?: { technicians: any[]; advisors: any[]; unassignedJobsCount: number };
  quality?: Record<string, any>;
  operationalMetrics?: Record<string, any>;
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
      } catch (err: any) {
        if (axios.isCancel(err) || controller.signal.aborted || err?.name === 'AbortError' || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        setError(err.response?.data?.message || err.message || 'Lỗi kết nối máy chủ.');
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
    fetchData();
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

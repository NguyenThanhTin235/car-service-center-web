'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useMonitoringPoll<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  intervalMs = 30_000
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [isStale, setIsStale] = useState(false);

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const abortRef = useRef<AbortController | null>(null);
  const lastSuccessRef = useRef<number>(0);

  const execute = useCallback(async (isInitial = false) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (isInitial) setLoading(true);
    else setRefreshing(true);

    try {
      const result = await fetcherRef.current(controller.signal);
      setData(result);
      setError(null);
      const now = Date.now();
      lastSuccessRef.current = now;
      setLastUpdatedAt(new Date(now));
      setIsStale(false);
    } catch (err: unknown) {
      const e = err as { name?: string; code?: string; response?: { status?: number; data?: { message?: string } } };
      if (e?.name === 'CanceledError' || e?.code === 'ERR_CANCELED') return;
      const status = e?.response?.status;
      setError(
        status === 403
          ? 'Bạn không có quyền truy cập Trung tâm Giám sát hệ thống.'
          : e?.response?.data?.message || 'Không thể tải dữ liệu giám sát.'
      );
      if (lastSuccessRef.current > 0 && Date.now() - lastSuccessRef.current > intervalMs * 2) {
        setIsStale(true);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [intervalMs]);

  useEffect(() => {
    void Promise.resolve().then(() => execute(true));

    if (intervalMs <= 0) {
      return () => abortRef.current?.abort();
    }

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void execute(false);
    }, intervalMs);

    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        if (lastSuccessRef.current > 0 && Date.now() - lastSuccessRef.current >= intervalMs) {
          void execute(false);
        }
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }

    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
      abortRef.current?.abort();
    };
  }, [execute, intervalMs]);

  const refetch = useCallback(() => {
    void execute(false);
  }, [execute]);

  return { data, loading, refreshing, error, lastUpdatedAt, isStale, refetch };
}

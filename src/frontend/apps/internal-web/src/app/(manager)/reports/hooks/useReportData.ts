'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchReportTab } from '../reportApi';
import type { ReportData, ReportFilters, ReportLoadState, ReportTab } from '../types';

function errorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const candidate = error as { response?: { data?: { message?: string } }; message?: string };
    return candidate.response?.data?.message || candidate.message || 'Không thể tải báo cáo. Vui lòng thử lại.';
  }
  return 'Không thể tải báo cáo. Vui lòng thử lại.';
}

function isEmptyReport(tab: ReportTab, data: ReportData): boolean {
  if (tab === 'executive') {
    const kpis = (data as Extract<ReportData, { kpis: unknown }>).kpis;
    return Object.values(kpis).every((value) => {
      if (value && typeof value === 'object') return Object.values(value).every((nested) => nested === null || nested === 0);
      return value === null || value === 0;
    });
  }
  if (tab === 'financial') {
    const financial = data as Extract<ReportData, { revenue: unknown }>;
    return financial.revenue.series.length === 0 && financial.receivables.rows.length === 0 &&
      financial.paymentMethodMix.length === 0 && financial.quotations.decidedCount === 0;
  }
  if (tab === 'operations') {
    const operations = data as Extract<ReportData, { services: unknown }>;
    return operations.services.rows.length === 0 && operations.workshop.funnel.length === 0 &&
      operations.workforce.technicians.length === 0 && operations.workforce.advisors.length === 0;
  }
  if (tab === 'inventory') {
    const inventory = data as Extract<ReportData, { snapshot: unknown }>;
    return inventory.snapshot.totalActiveSkus === 0 && inventory.items.length === 0;
  }
  const qualityWarranty = data as Extract<ReportData, { quality: unknown }>;
  return qualityWarranty.quality.metrics.qcRecordCount === 0 && qualityWarranty.warranty.metrics.warrantyWorkOrderCount === 0;
}

export function useReportData(tab: ReportTab, filters: ReportFilters, inventoryPage = 1, inventoryLimit = 25) {
  const [state, setState] = useState<ReportLoadState>({ status: 'loading' });
  const [revision, setRevision] = useState(0);

  const { startDate, endDate, basis, granularity } = filters;

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => setState({ status: 'loading' }));
    if (startDate && endDate && startDate > endDate) {
      queueMicrotask(() => setState({ status: 'error', message: 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.' }));
      return () => controller.abort();
    }
    fetchReportTab(tab, { tab, startDate, endDate, basis, granularity }, controller.signal, inventoryPage, inventoryLimit)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState(isEmptyReport(tab, data) ? { status: 'empty', tab, data } : { status: 'data', tab, data });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const canceled = error && typeof error === 'object' &&
          ((error as { code?: string }).code === 'ERR_CANCELED' || (error as { name?: string }).name === 'CanceledError');
        if (!canceled) setState({ status: 'error', message: errorMessage(error) });
      });
    return () => controller.abort();
  }, [tab, startDate, endDate, basis, granularity, inventoryPage, inventoryLimit, revision]);

  const effectiveState: ReportLoadState = (state.status === 'data' || state.status === 'empty') && state.tab !== tab
    ? { status: 'loading' }
    : state;
  const retry = useCallback(() => setRevision((value) => value + 1), []);
  return { state: effectiveState, retry };
}

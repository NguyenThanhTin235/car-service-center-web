'use client';

import { Suspense, useState } from 'react';
import { ReportExportButton } from './components/ReportExportButton';
import { ReportFilterBar } from './components/ReportFilterBar';
import { ReportStateView } from './components/ReportStateView';
import { useReportData } from './hooks/useReportData';
import { useReportFilters } from './hooks/useReportFilters';
import { ExecutiveTab } from './tabs/ExecutiveTab';
import { FinancialTab } from './tabs/FinancialTab';
import { InventoryTab } from './tabs/InventoryTab';
import { OperationsTab } from './tabs/OperationsTab';
import { QualityWarrantyTab } from './tabs/QualityWarrantyTab';
import type { ReportData, ReportFilters, ReportTab } from './types';

type ReportContentProps = {
  data: ReportData;
  tab: ReportTab;
  filters: ReportFilters;
  onInventoryPageChange: (page: number) => void;
  onInventoryPageSizeChange: (size: number) => void;
};

function ReportContent({ data, tab, filters, onInventoryPageChange, onInventoryPageSizeChange }: ReportContentProps) {
  switch (tab) {
    case 'executive': return <ExecutiveTab data={data as Extract<ReportData, { kpis: unknown }>} />;
    case 'financial': return <FinancialTab data={data as Extract<ReportData, { revenue: unknown }>} />;
    case 'operations': return <OperationsTab data={data as Extract<ReportData, { services: unknown }>} />;
    case 'inventory': return <InventoryTab data={data as Extract<ReportData, { snapshot: unknown }>} filters={filters} onPageChange={onInventoryPageChange} onPageSizeChange={onInventoryPageSizeChange} />;
    case 'quality-warranty': return <QualityWarrantyTab data={data as Extract<ReportData, { quality: unknown }>} />;
  }
}

function ReportPageContent() {
  const { filters, updateFilters } = useReportFilters();
  const [inventoryPage, setInventoryPage] = useState(1);
  const [inventoryPageSize, setInventoryPageSize] = useState(25);
  const [hasPendingDateChange, setHasPendingDateChange] = useState(false);
  const { state, retry } = useReportData(filters.tab, filters, inventoryPage, inventoryPageSize);

  const handleFilterChange = (partial: Partial<ReportFilters>) => {
    setInventoryPage(1);
    updateFilters(partial);
  };
  const handleInventoryPageSizeChange = (size: number) => {
    setInventoryPageSize(size);
    setInventoryPage(1);
  };

  const content = state.status === 'data' || state.status === 'empty'
    ? <ReportContent
        data={state.data}
        tab={state.tab}
        filters={filters}
        onInventoryPageChange={setInventoryPage}
        onInventoryPageSizeChange={handleInventoryPageSizeChange}
      />
    : null;

  return (
    <main className="flex min-w-0 w-full flex-col gap-5 pb-8">
      <ReportFilterBar
        filters={filters}
        onChange={handleFilterChange}
        onStatistics={handleFilterChange}
        onPendingDateChange={setHasPendingDateChange}
        isLoading={state.status === 'loading'}
        actions={<ReportExportButton filters={filters} hasPendingDateChange={hasPendingDateChange} />}
      />
      <ReportStateView state={state} onRetry={retry}>{content}</ReportStateView>
    </main>
  );
}

function PageSkeleton() {
  return (
    <div className="flex min-w-0 w-full flex-col gap-5 pb-8" aria-label="Đang tải báo cáo">
      <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />)}
      </div>
      <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
    </div>
  );
}

export default function ReportsPage() {
  return <Suspense fallback={<PageSkeleton />}><ReportPageContent /></Suspense>;
}

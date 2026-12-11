'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { ReportBasis, ReportFilters, ReportGranularity, ReportTab } from '../types';

const tabs: ReportTab[] = ['executive', 'financial', 'operations', 'inventory', 'quality-warranty'];
const dateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? '00';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

function defaults(): ReportFilters {
  const endDate = dateKey(new Date());
  return { tab: 'executive', startDate: `${endDate.slice(0, 7)}-01`, endDate, basis: 'cash', granularity: 'day' };
}

function fromParams(search: URLSearchParams): ReportFilters {
  const base = defaults();
  const tab = search.get('tab') as ReportTab | null;
  const basis = search.get('basis') as ReportBasis | null;
  const granularity = search.get('granularity') as ReportGranularity | null;
  return {
    tab: tab && tabs.includes(tab) ? tab : base.tab,
    startDate: search.get('startDate') || base.startDate,
    endDate: search.get('endDate') || base.endDate,
    basis: basis === 'accrual' ? 'accrual' : 'cash',
    granularity: granularity && ['day', 'week', 'month'].includes(granularity) ? granularity : 'day',
  };
}

export function useReportFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<ReportFilters>(() => fromParams(new URLSearchParams(searchParams.toString())));

  useEffect(() => {
    queueMicrotask(() => setFilters(fromParams(new URLSearchParams(searchParams.toString()))));
  }, [searchParams]);

  const updateFilters = useCallback((partial: Partial<ReportFilters>) => {
    const next = { ...filters, ...partial };
    setFilters(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', next.tab);
    params.set('startDate', next.startDate);
    params.set('endDate', next.endDate);
    params.set('basis', next.basis);
    params.set('granularity', next.granularity);
    params.delete('compare');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [filters, pathname, router, searchParams]);

  return { filters, updateFilters };
}

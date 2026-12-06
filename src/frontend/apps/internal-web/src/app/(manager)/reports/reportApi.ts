import api from '@/lib/axios';
import type {
  ApiEnvelope,
  ExecutiveData,
  FinancialData,
  InventoryData,
  OperationsData,
  QualityData,
  QualityWarrantyData,
  ReportExportDocument,
  ReportExportJob,
  ReportFilters,
  ReportScope,
  ReportTab,
} from './types';

function queryParams(filters: ReportFilters) {
  return {
    startDate: filters.startDate,
    endDate: filters.endDate,
    basis: filters.basis,
    granularity: filters.granularity,
    compare: 'none',
    page: 1,
    limit: 100,
  };
}

async function getData<T>(path: string, params: Record<string, unknown>, signal: AbortSignal): Promise<T> {
  const response = await api.get<ApiEnvelope<T>>(path, { params, signal });
  if (!response.data?.success) throw new Error(response.data?.message || 'Không thể tải báo cáo.');
  return response.data.data;
}

export async function fetchReportTab(tab: ReportTab, filters: ReportFilters, signal: AbortSignal, inventoryPage = 1, inventoryLimit = 25) {
  const params = queryParams(filters);
  switch (tab) {
    case 'executive':
      return getData<ExecutiveData>('/api/v2/reports/executive', params, signal);
    case 'financial':
      return getData<FinancialData>('/api/v2/reports/financial', params, signal);
    case 'operations': {
      const [services, workshop, workforce] = await Promise.all([
        getData<OperationsData['services']>('/api/v2/reports/services', params, signal),
        getData<OperationsData['workshop']>('/api/v2/reports/workshop', params, signal),
        getData<OperationsData['workforce']>('/api/v2/reports/workforce', params, signal),
      ]);
      return { services, workshop, workforce } satisfies OperationsData;
    }
    case 'inventory':
      return getData<InventoryData>('/api/v2/reports/inventory', { ...params, page: inventoryPage, limit: inventoryLimit }, signal);
    case 'quality-warranty': {
      const [quality, warranty] = await Promise.all([
        getData<QualityData>('/api/v2/reports/quality', { ...params, groupBy: 'item' }, signal),
        getData<QualityWarrantyData['warranty']>('/api/v2/reports/warranty', { ...params, groupBy: 'CATEGORY' }, signal),
      ]);
      return { quality, warranty } satisfies QualityWarrantyData;
    }
  }
}

export async function downloadReportFile(
  scope: ReportScope,
  filters: ReportFilters,
  format: 'csv' | 'pdf',
  signal?: AbortSignal,
  table?: string
): Promise<{ blob: Blob; fileName?: string; rowCount: number; truncated: boolean }> {
  const response = await api.get('/api/v2/reports/export', {
    params: {
      scope,
      format,
      startDate: filters.startDate,
      endDate: filters.endDate,
      basis: filters.basis,
      granularity: filters.granularity,
      compare: 'none',
      page: 1,
      limit: 100,
      groupBy: scope === 'quality' ? 'item' : scope === 'warranty' ? 'CATEGORY' : undefined,
      table,
    },
    responseType: 'blob',
    signal,
  });
  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const fileName = disposition?.match(/filename="?([^";]+)"?/i)?.[1];
  return {
    blob: response.data as Blob,
    fileName,
    rowCount: Number(response.headers?.['x-report-row-count'] ?? 0),
    truncated: String(response.headers?.['x-report-truncated'] ?? 'false') === 'true',
  };
}

export async function fetchReportExportPayload(
  scope: ReportTab,
  filters: ReportFilters,
  signal?: AbortSignal
): Promise<{ payload: ReportExportDocument; rowCount: number; truncated: boolean }> {
  const response = await api.get<ApiEnvelope<ReportExportDocument>>('/api/v2/reports/export', {
    params: {
      scope,
      format: 'json',
      startDate: filters.startDate,
      endDate: filters.endDate,
      basis: filters.basis,
      granularity: filters.granularity,
      compare: 'none',
      page: 1,
      limit: 100,
    },
    signal,
  });
  if (!response.data?.success) throw new Error(response.data?.message || 'Không thể tạo dữ liệu xuất báo cáo.');
  return {
    payload: response.data.data,
    rowCount: Number(response.headers?.['x-report-row-count'] ?? response.data.data.totalRows ?? 0),
    truncated: String(response.headers?.['x-report-truncated'] ?? String(response.data.data.truncated)) === 'true',
  };
}

export async function createReportExportJob(
  scope: ReportTab,
  filters: ReportFilters,
  format: 'csv' | 'pdf' | 'json',
  table?: string
): Promise<ReportExportJob> {
  const response = await api.post<ApiEnvelope<ReportExportJob>>('/api/v2/reports/export-jobs', {
    scope,
    format,
    startDate: filters.startDate,
    endDate: filters.endDate,
    basis: filters.basis,
    granularity: filters.granularity,
    compare: 'none',
    page: 1,
    limit: 100,
    groupBy: scope === 'quality-warranty' ? 'PART' : undefined,
    table: format === 'csv' ? table : undefined,
  });
  if (!response.data?.success) throw new Error(response.data?.message || 'Không thể tạo tác vụ xuất báo cáo.');
  return response.data.data;
}

export async function listReportExportJobs(): Promise<ReportExportJob[]> {
  const response = await api.get<ApiEnvelope<ReportExportJob[]>>('/api/v2/reports/export-jobs');
  if (!response.data?.success) throw new Error(response.data?.message || 'Không thể tải tệp báo cáo gần đây.');
  return response.data.data;
}

export async function downloadReportExportJob(jobId: string): Promise<void> {
  const response = await api.get<Blob>(`/api/v2/reports/export-jobs/${encodeURIComponent(jobId)}/download`, {
    responseType: 'blob',
  });
  const blob = response.data;
  const contentType = String(response.headers?.['content-type'] ?? '');
  if (contentType.includes('application/json')) {
    const envelope = JSON.parse(await blob.text()) as ApiEnvelope<{ downloadUrl: string; fileName: string }>;
    if (!envelope.success || !envelope.data?.downloadUrl) throw new Error(envelope.message || 'Không thể tải tệp báo cáo.');
    window.location.assign(envelope.data.downloadUrl);
    return;
  }
  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const fileName = disposition?.match(/filename="?([^";]+)"?/i)?.[1] || `bao-cao-${jobId}.csv`;
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

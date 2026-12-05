import PDFDocument from 'pdfkit';
import { AuditAction, AuditStatus } from '@prisma/client';
import {
  reportExportQuerySchema,
  validateReportQuery,
  type ReportQuery,
} from '../../dtos/report-v2.dto';
import { ReportError, parseReportDateRange } from './report-date.util';
import { auditLogService } from '../audit-log.service';
import { systemConfigService } from '../system-config.service';
import { escapeCsvCell } from '../../utils/audit-sanitizer.util';
import { registerVietnameseFonts } from '../../utils/pdf-font.util';
import { maskExportRows } from './report-pii-masker.util';
import { executiveReportService } from './executive-report.service';
import { financialReportService } from './financial-report.service';
import { operationsReportService } from './operations-report.service';
import { inventoryReportService } from './inventory-report.service';
import { qualityWarrantyReportService } from './quality-warranty-report.service';

export const MAX_EXPORT_ROWS = 5000;
const REPORT_DISCLAIMER = 'Báo cáo quản trị nội bộ — Không có giá trị pháp lý thay thế hóa đơn/chứng từ kế toán.';

type ReportScope =
  | 'executive' | 'financial' | 'operations' | 'services' | 'inventory' | 'workshop'
  | 'workforce' | 'quality-warranty' | 'quality' | 'warranty';
type ExportFormat = 'csv' | 'pdf' | 'json';
type ExportQuery = ReportQuery & {
  scope: ReportScope;
  format: ExportFormat;
  basis?: 'cash' | 'accrual';
  groupBy?: string;
  table?: string;
};
type ExportActor = { id?: number; email?: string; roles?: string[]; permissions?: string[] };
type ExportValue = string | number | null;
type ExportRow = Record<string, unknown>;

export interface ReportExportColumn {
  key: string;
  label: string;
  format?: 'text' | 'currency' | 'number' | 'percent';
}

export interface ReportExportSheet {
  key: string;
  name: string;
  title: string;
  columns: ReportExportColumn[];
  rows: Array<Record<string, ExportValue>>;
}

export interface ReportExportDocument {
  title: string;
  scope: ReportScope;
  period: { startDate: string; endDate: string; timezone: string };
  generatedAt: string;
  workshopName: string;
  kpis: Array<{ label: string; value: ExportValue; detail?: string }>;
  sheets: ReportExportSheet[];
  warnings: string[];
  totalRows: number;
  truncated: boolean;
}

const LABELS: Record<string, string> = {
  date: 'Ngày', dateKey: 'Ngày', revenue: 'Doanh thu', totalRevenue: 'Tổng doanh thu',
  invoiceCount: 'Số hóa đơn', paidInvoiceCount: 'Số hóa đơn đã thu', invoiceId: 'Mã hóa đơn',
  invoiceNumber: 'Số hóa đơn', workOrderId: 'Mã lệnh sửa chữa', amountDue: 'Còn phải thu',
  issuedAt: 'Ngày phát hành', ageDays: 'Số ngày từ ngày phát hành', ageBucket: 'Nhóm tuổi từ ngày phát hành',
  paymentMethod: 'Phương thức thanh toán', paymentCount: 'Số giao dịch', totalAmount: 'Tổng tiền',
  lineType: 'Loại hạng mục', lineCount: 'Số hạng mục', serviceId: 'Mã dịch vụ', serviceName: 'Tên dịch vụ',
  count: 'Số lượt', sharePercent: 'Tỷ trọng (%)', status: 'Trạng thái', technicianId: 'Mã kỹ thuật viên',
  technicianName: 'Kỹ thuật viên', completedJobs: 'Lệnh việc hoàn tất', actualHours: 'Giờ thực tế phân bổ',
  actualHoursCoverageCount: 'Số việc có giờ thực tế', equalSplitFallbackCount: 'Số việc chia đều dự phòng',
  advisorId: 'Mã cố vấn', advisorName: 'Cố vấn dịch vụ', completedWorkOrders: 'Lệnh hoàn tất',
  activeWorkOrders: 'Lệnh đang hoạt động', sku: 'Mã phụ tùng', name: 'Tên phụ tùng', categoryId: 'Mã nhóm',
  categoryName: 'Nhóm phụ tùng', onHand: 'Tồn hiện tại', reorderLevel: 'Mức đặt hàng', deficit: 'Thiếu so với mức đặt hàng',
  openingOnHand: 'Tồn đầu kỳ', receiptQty: 'Nhập trong kỳ', issueQty: 'Xuất trong kỳ', returnQty: 'Hoàn kho',
  adjustmentQty: 'Điều chỉnh', netChange: 'Biến động ròng', closingOnHand: 'Tồn cuối kỳ', reconciled: 'Đối soát',
  cash: 'Tiền mặt', card: 'Thẻ', qrTransfer: 'Chuyển khoản QR', total: 'Tổng cộng',
  averageCost: 'Giá vốn bình quân', estimatedValue: 'Giá trị tồn ước tính', itemId: 'Mã phụ tùng',
  netIssuedQuantity: 'Xuất ròng', issuedQuantity: 'Số lượng xuất', returnedQuantity: 'Số lượng trả',
  receivedQuantity: 'Số lượng nhập', netIssuedCost: 'Giá vốn xuất ròng', label: 'Nội dung',
  templateName: 'Mẫu kiểm tra', itemName: 'Hạng mục kiểm tra', templateItemName: 'Tiêu chí kiểm tra',
  templateItemId: 'Mã tiêu chí', warrantyJobCount: 'Số việc bảo hành', partCount: 'Số lượng phụ tùng',
  quantity: 'Số lượng', netCost: 'Chi phí ròng', category: 'Nhóm', value: 'Giá trị', metric: 'Chỉ số', detail: 'Ghi chú',
  qcRecordCount: 'Lượt kiểm tra QC', passedRecordCount: 'Lượt đạt QC', failedRecordCount: 'Lượt không đạt QC',
  overallPassRate: 'Tỷ lệ đạt QC (%)', completedJobCount: 'Công việc hoàn tất', reworkJobCount: 'Công việc làm lại',
  reworkRate: 'Tỷ lệ làm lại (%)', warrantyWorkOrderCount: 'Lệnh bảo hành', warrantyPartQuantity: 'Số lượng phụ tùng bảo hành',
  netWarrantyPartCost: 'Giá vốn phụ tùng bảo hành', unattributedWarrantyJobCount: 'Ca bảo hành chưa quy trách nhiệm',
};

const ENUM_VALUE_LABELS: Record<string, Record<string, string>> = {
  paymentMethod: {
    CASH: 'Tiền mặt', CARD: 'Thẻ', QR_TRANSFER: 'Chuyển khoản QR', TRANSFER: 'Chuyển khoản ngân hàng',
    BANK_TRANSFER: 'Chuyển khoản ngân hàng', SEPAY: 'Chuyển khoản VietQR', VIETQR: 'Chuyển khoản VietQR',
    VNPAY: 'Cổng VNPay', POS: 'Quẹt thẻ POS',
  },
  lineType: {
    PACKAGE: 'Dịch vụ trọn gói', LABOUR: 'Nhân công', PART: 'Phụ tùng', MATERIAL: 'Vật tư', FEE: 'Phụ phí',
  },
  status: {
    DRAFT: 'Bản nháp', IN_PLANNING: 'Lập kế hoạch', PENDING_APPROVAL: 'Chờ duyệt', APPROVED: 'Đã duyệt',
    IN_PROGRESS: 'Đang sửa', BILLING_REQUESTED: 'Chờ thanh toán', FINANCIAL_CLEARED: 'Đã thanh toán',
    RELEASED: 'Đã bàn giao', CLOSED: 'Đã đóng', CANCELLED: 'Đã hủy',
  },
  ageBucket: {
    '0-7d': '0–7 ngày', '8-30d': '8–30 ngày', '31d+': 'Trên 30 ngày', unknown: 'Chưa rõ',
  },
  basis: {
    cash: 'Tiền đã thu', accrual: 'Hóa đơn đã phát hành',
  },
};

const EXECUTIVE_METRIC_LABELS: Record<string, string> = {
  'revenue.value': 'Doanh thu',
  'revenue.basis': 'Cơ sở doanh thu',
  'paidInvoices.value': 'Hóa đơn đã thu',
  'completedWorkOrders.value': 'Lệnh hoàn tất',
  'completedWorkOrders.previousPeriodValue': 'Lệnh hoàn tất kỳ trước',
  'completedWorkOrders.delta': 'Chênh lệch lệnh hoàn tất',
  averageCycleTimeHours: 'Chu kỳ sửa chữa TB (giờ)',
  'inventory.lowStockCount': 'Sắp chạm mức đặt hàng',
  'inventory.outOfStockCount': 'Mã đã hết hàng',
  'inventory.estimatedCostValue': 'Giá vốn tồn kho ước tính',
  'quality.overallPassRate': 'Tỷ lệ đạt kiểm tra QC (%)',
  'quality.reworkRate': 'Tỷ lệ làm lại (%)',
  'quality.qcRecordCount': 'Lượt kiểm tra QC',
  'warranty.workOrderCount': 'Ca bảo hành',
  'warranty.netWarrantyPartCost': 'Giá vốn phụ tùng bảo hành ròng',
  'warranty.unattributedJobCount': 'Ca bảo hành chưa quy trách nhiệm',
  'openReceivables.invoiceCount': 'Hóa đơn còn phải thu',
  'openReceivables.amountDue': 'Công nợ đang mở',
};

const SHEET_TITLES: Record<string, string> = {
  executiveSummary: 'Tổng quan điều hành', series: 'Doanh thu theo kỳ', receivables: 'Công nợ phải thu',
  paymentMethodMix: 'Tổng hợp theo phương thức', revenueByLineType: 'Cơ cấu hạng mục hóa đơn (trước chiết khấu)',
  dailyPaymentReconciliation: 'Đối soát tiền thu theo ngày', services: 'Dịch vụ', funnel: 'Trạng thái lệnh sửa chữa',
  technicians: 'Hiệu suất kỹ thuật viên', advisors: 'Hiệu suất cố vấn', items: 'Tồn kho',
  topConsumedItems: 'Phụ tùng sử dụng', periodLedgerSummary: 'Nhập – Xuất – Tồn theo kỳ',
  topFailures: 'Lỗi kiểm tra chất lượng', warrantyRows: 'Chi tiết bảo hành', technicianRows: 'Kỹ thuật viên bảo hành',
};

function primitiveValue(value: unknown): ExportValue | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  return undefined;
}

function localizeExportCell(key: string, value: ExportValue): ExportValue {
  if (typeof value !== 'string') return value;
  if (key === 'reconciled') return value === 'Có' ? 'Khớp' : value === 'Không' ? 'Cần kiểm tra' : value;
  if (key === 'metric') return EXECUTIVE_METRIC_LABELS[value] ?? value;
  if (key === 'value' && (value === 'cash' || value === 'accrual')) return ENUM_VALUE_LABELS.basis[value] ?? value;
  return ENUM_VALUE_LABELS[key]?.[value] ?? value;
}

function labelFor(key: string): string {
  if (LABELS[key]) return LABELS[key];
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (first) => first.toUpperCase());
}

function columnFormat(key: string): ReportExportColumn['format'] {
  if (/percent|rate/i.test(key)) return 'percent';
  if (/revenue|amount|cost|value|price/i.test(key)) return 'currency';
  if (/count|quantity|hours|days|onHand|level|deficit/i.test(key)) return 'number';
  return 'text';
}

export function capExportRows<T>(rows: T[], maxRows = MAX_EXPORT_ROWS): { rows: T[]; truncated: boolean } {
  return { rows: rows.slice(0, maxRows), truncated: rows.length > maxRows };
}

/** Retained as a public utility for the legacy CSV seam and its callers. */
export function toCsv(rows: ExportRow[]): string {
  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  if (!headers.length) return '\uFEFF';
  const lines = [headers.map((header) => escapeCsvCell(labelFor(header))).join(',')];
  for (const row of rows) lines.push(headers.map((header) => escapeCsvCell(primitiveValue(row[header]) ?? '')).join(','));
  return `\uFEFF${lines.join('\r\n')}`;
}

function makeSheet(key: string, rowsInput: unknown, title?: string): ReportExportSheet | null {
  if (!Array.isArray(rowsInput)) return null;
  const rows = rowsInput.flatMap((input) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return [];
    const row: Record<string, ExportValue> = {};
    for (const [keyName, value] of Object.entries(input as Record<string, unknown>)) {
      const cell = primitiveValue(value);
      if (cell !== undefined) row[keyName] = localizeExportCell(keyName, cell);
    }
    return Object.keys(row).length ? [row] : [];
  });
  if (!rows.length) return null;
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  return {
    key,
    name: key.slice(0, 31),
    title: title ?? SHEET_TITLES[key] ?? labelFor(key),
    columns: keys.map((columnKey) => ({
      key: columnKey,
      label: key === 'revenueByLineType' && columnKey === 'totalAmount' ? 'Giá trị dòng trước chiết khấu' : labelFor(columnKey),
      format: columnFormat(columnKey),
    })),
    rows,
  };
}

function getPath(source: unknown, path: string[]): unknown {
  let value = source;
  for (const key of path) {
    if (!value || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

function rowsAt(source: unknown, path: string[]): unknown {
  return getPath(source, path);
}

function buildSheets(scope: ReportScope, data: Record<string, unknown>): ReportExportSheet[] {
  const sheets: Array<ReportExportSheet | null> = [];
  const add = (key: string, value: unknown) => sheets.push(makeSheet(key, value));

  if (scope === 'executive') {
    const kpiRows = Object.entries((data.kpis ?? {}) as Record<string, unknown>).flatMap(([key, item]) => {
      if (!item || typeof item !== 'object') return [{ metric: key, value: item }];
      return Object.entries(item as Record<string, unknown>).flatMap(([nestedKey, nested]) => {
        const cell = primitiveValue(nested);
        return cell === undefined ? [] : [{ metric: `${key}.${nestedKey}`, value: cell }];
      });
    });
    add('executiveSummary', kpiRows);
  } else if (scope === 'financial') {
    add('series', rowsAt(data, ['revenue', 'series']));
    add('receivables', rowsAt(data, ['receivables', 'rows']));
    add('paymentMethodMix', data.paymentMethodMix);
    add('revenueByLineType', data.revenueByLineType);
    add('dailyPaymentReconciliation', data.dailyPaymentReconciliation);
  } else if (scope === 'services') {
    add('services', data.rows);
  } else if (scope === 'workshop') {
    add('funnel', data.funnel);
  } else if (scope === 'workforce') {
    add('technicians', data.technicians);
    add('advisors', data.advisors);
  } else if (scope === 'inventory') {
    add('items', data.items);
    add('topConsumedItems', data.topConsumedItems);
    add('periodLedgerSummary', data.periodLedgerSummary);
  } else if (scope === 'quality') {
    add('topFailures', data.topFailures);
  } else if (scope === 'warranty') {
    add('warrantyRows', data.rows);
    add('technicianRows', getPath(data, ['attribution', 'technicianRows']));
  } else if (scope === 'operations') {
    const services = data.services as Record<string, unknown>;
    const workshop = data.workshop as Record<string, unknown>;
    const workforce = data.workforce as Record<string, unknown>;
    add('services', services?.rows);
    add('funnel', workshop?.funnel);
    add('technicians', workforce?.technicians);
    add('advisors', workforce?.advisors);
  } else if (scope === 'quality-warranty') {
    const quality = data.quality as Record<string, unknown>;
    const warranty = data.warranty as Record<string, unknown>;
    add('topFailures', quality?.topFailures);
    add('warrantyRows', warranty?.rows);
    add('technicianRows', getPath(warranty, ['attribution', 'technicianRows']));
  }
  return sheets.filter((sheet): sheet is ReportExportSheet => Boolean(sheet));
}

function collectKpis(scope: ReportScope, data: Record<string, unknown>): ReportExportDocument['kpis'] {
  const kpis: ReportExportDocument['kpis'] = [];
  const add = (label: string, value: unknown, detail?: string) => {
    const cell = primitiveValue(value);
    if (cell !== undefined && cell !== null) kpis.push({ label, value: cell, ...(detail ? { detail } : {}) });
  };
  if (scope === 'executive') {
    const metrics = data.kpis as Record<string, unknown> | undefined;
    for (const [key, label] of Object.entries({
      revenue: 'Doanh thu đã thu', paidInvoices: 'Hóa đơn đã thu', completedWorkOrders: 'Lệnh hoàn tất',
      averageCycleTimeHours: 'Chu kỳ sửa chữa trung bình',
    })) {
      const value = metrics?.[key];
      add(label, value && typeof value === 'object' ? (value as Record<string, unknown>).value : value);
    }
    const inventory = metrics?.inventory as Record<string, unknown> | undefined;
    add('Sắp chạm mức đặt hàng', inventory?.lowStockCount);
    const retention = data.customerRetention as Record<string, unknown> | undefined;
    add('Tỷ lệ khách quay lại', retention?.returningRate);
    const quality = metrics?.quality as Record<string, unknown> | undefined;
    add('Tỷ lệ đạt kiểm tra QC', quality?.overallPassRate);
    const warranty = metrics?.warranty as Record<string, unknown> | undefined;
    add('Giá vốn phụ tùng bảo hành', warranty?.netWarrantyPartCost);
    const ar = metrics?.openReceivables as Record<string, unknown> | undefined;
    add('Công nợ đang mở', ar?.amountDue);
  } else if (scope === 'financial') {
    const revenue = data.revenue as Record<string, unknown> | undefined;
    add('Doanh thu', revenue?.total);
    add('Hóa đơn đã thu', revenue?.paidInvoiceCount);
    add('Giá trị đơn trung bình', revenue?.averageOrderValue);
    const receivables = data.receivables as Record<string, unknown> | undefined;
    add('Công nợ đang mở', receivables?.amountDue);
    add('Hóa đơn còn phải thu', receivables?.openInvoiceCount);
  } else if (scope === 'inventory') {
    const snapshot = data.snapshot as Record<string, unknown> | undefined;
    add('Phụ tùng sắp chạm mức đặt hàng', snapshot?.lowStockCount);
    add('Phụ tùng hết hàng', snapshot?.outOfStockCount);
    add('Giá trị tồn ước tính', snapshot?.estimatedCostValue);
  } else if (scope === 'operations') {
    const workshop = data.workshop as Record<string, unknown> | undefined;
    add('Lệnh sửa chữa hoàn tất', workshop?.completedWorkOrders);
    add('Chu kỳ sửa chữa trung bình (giờ)', workshop?.cycleTimeHours);
  } else if (scope === 'quality-warranty') {
    const quality = (data.quality ?? {}) as Record<string, unknown>;
    const metrics = quality.metrics as Record<string, unknown> | undefined;
    add('Tỷ lệ đạt kiểm tra QC', metrics?.overallPassRate);
    add('Lệnh việc cần làm lại', metrics?.reworkJobCount);
    const warranty = (data.warranty ?? {}) as Record<string, unknown>;
    const warrantyMetrics = warranty.metrics as Record<string, unknown> | undefined;
    add('Chi phí phụ tùng bảo hành', warrantyMetrics?.netWarrantyPartCost);
  } else {
    const metrics = data.metrics as Record<string, unknown> | undefined;
    for (const [key, label] of Object.entries(metrics ?? {})) add(labelFor(key), metrics?.[key]);
  }
  return kpis;
}

function hasTruncatedData(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(hasTruncatedData);
  const record = value as Record<string, unknown>;
  for (const [key, nested] of Object.entries(record)) {
    if ((key === 'meta' || key.endsWith('Meta')) && nested && typeof nested === 'object') {
      const meta = nested as Record<string, unknown>;
      if (meta.truncated === true || (typeof meta.total === 'number' && typeof meta.limit === 'number' && meta.total > meta.limit)) return true;
    }
    if (hasTruncatedData(nested)) return true;
  }
  return false;
}

function flattenScopeData(scope: ReportScope, data: unknown): Array<{ scope: ReportScope; data: Record<string, unknown> }> {
  return [{ scope, data: (data ?? {}) as Record<string, unknown> }];
}

async function loadExportData(query: ExportQuery): Promise<{ data: unknown; truncated: boolean }> {
  const request = { ...query, page: 1, limit: 100 };
  let data: unknown;
  if (query.scope === 'executive') {
    data = await executiveReportService.getExecutiveReport(request);
  } else if (query.scope === 'financial') {
    data = await financialReportService.getFinancialReport({ ...request, basis: query.basis ?? 'cash' }, { exportLimit: MAX_EXPORT_ROWS });
  } else if (query.scope === 'operations') {
    const [services, workshop, workforce] = await Promise.all([
      operationsReportService.getServicesReport(request, { exportLimit: MAX_EXPORT_ROWS }),
      operationsReportService.getWorkshopReport(request),
      operationsReportService.getWorkforceReport(request, { exportLimit: MAX_EXPORT_ROWS }),
    ]);
    data = { services, workshop, workforce };
  } else if (query.scope === 'services') {
    data = await operationsReportService.getServicesReport(request, { exportLimit: MAX_EXPORT_ROWS });
  } else if (query.scope === 'inventory') {
    data = await inventoryReportService.getInventoryReport(request, { exportLimit: MAX_EXPORT_ROWS });
  } else if (query.scope === 'workshop') {
    data = await operationsReportService.getWorkshopReport(request);
  } else if (query.scope === 'workforce') {
    data = await operationsReportService.getWorkforceReport(request, { exportLimit: MAX_EXPORT_ROWS });
  } else if (query.scope === 'quality-warranty') {
    const qualityGroupBy = query.groupBy === 'template' ? 'template' : 'item';
    const warrantyGroupBy = ['TECHNICIAN', 'CATEGORY', 'PART'].includes(query.groupBy ?? '') ? query.groupBy : 'PART';
    const [quality, warranty] = await Promise.all([
      qualityWarrantyReportService.getQualityReport({ ...request, groupBy: qualityGroupBy }, { includeAllFailures: true }),
      qualityWarrantyReportService.getWarrantyReport({ ...request, groupBy: warrantyGroupBy }, { exportLimit: MAX_EXPORT_ROWS }),
    ]);
    data = { quality, warranty };
  } else if (query.scope === 'quality') {
    const groupBy = query.groupBy === 'template' ? 'template' : 'item';
    data = await qualityWarrantyReportService.getQualityReport({ ...request, groupBy }, { includeAllFailures: true });
  } else {
    const groupBy = ['TECHNICIAN', 'CATEGORY', 'PART'].includes(query.groupBy ?? '') ? query.groupBy : 'PART';
    data = await qualityWarrantyReportService.getWarrantyReport({ ...request, groupBy }, { exportLimit: MAX_EXPORT_ROWS });
  }
  return { data, truncated: hasTruncatedData(data) };
}

function buildDocument(
  query: ExportQuery,
  data: unknown,
  workshopName: string,
  period: ReportExportDocument['period'],
  wasTruncated: boolean,
  actorPermissions: readonly string[]
): ReportExportDocument {
  const dataByScope = flattenScopeData(query.scope, data);
  const sheets = dataByScope
    .flatMap(({ scope, data: scopeData }) => buildSheets(scope, scopeData))
    .map((sheet) => ({ ...sheet, rows: maskExportRows(sheet.rows, actorPermissions) }));
  const kpis = dataByScope.flatMap(({ scope, data: scopeData }) => collectKpis(scope, scopeData));
  if (sheets.length === 0) {
    const summary = makeSheet('executiveSummary', kpis.map(({ label, value, detail }) => ({ label, value, detail: detail ?? null })));
    if (summary) sheets.push(summary);
  }
  let remaining = MAX_EXPORT_ROWS;
  let truncated = wasTruncated;
  const cappedSheets = sheets.map((sheet) => {
    if (sheet.rows.length > remaining) truncated = true;
    const rows = sheet.rows.slice(0, remaining);
    remaining = Math.max(0, remaining - rows.length);
    return { ...sheet, rows };
  }).filter((sheet) => sheet.rows.length > 0);
  const totalRows = cappedSheets.reduce((sum, sheet) => sum + sheet.rows.length, 0);
  const dataWarnings = dataByScope.flatMap(({ data: scopeData }) => {
    const quality = scopeData.dataQuality as Record<string, unknown> | undefined;
    const warnings = quality?.warnings;
    return Array.isArray(warnings) ? warnings.filter((warning): warning is string => typeof warning === 'string') : [];
  });
  const warnings = Array.from(new Set([
    ...dataWarnings,
    ...(query.scope === 'financial' && sheets.some((sheet) => sheet.key === 'revenueByLineType')
      ? ['Giá trị dòng hóa đơn được thể hiện trước chiết khấu cấp hóa đơn; không phân bổ ngược chiết khấu theo từng dòng.']
      : []),
    ...(truncated ? ['Dữ liệu đã đạt giới hạn 5.000 dòng; báo cáo có thể chưa bao gồm toàn bộ chi tiết.'] : []),
  ]));
  const titles: Record<ReportScope, string> = {
    executive: 'Báo cáo tổng quan điều hành', financial: 'Báo cáo tài chính quản trị',
    operations: 'Báo cáo điều hành xưởng', services: 'Báo cáo dịch vụ', inventory: 'Báo cáo tồn kho',
    workshop: 'Báo cáo luồng công việc', workforce: 'Báo cáo nhân sự vận hành',
    'quality-warranty': 'Báo cáo chất lượng và bảo hành', quality: 'Báo cáo chất lượng', warranty: 'Báo cáo bảo hành',
  };
  return {
    title: titles[query.scope],
    scope: query.scope,
    period,
    generatedAt: new Date().toISOString(),
    workshopName,
    kpis,
    sheets: cappedSheets,
    warnings,
    totalRows,
    truncated,
  };
}

function formatCell(value: ExportValue, format?: ReportExportColumn['format']): string {
  if (value === null) return '';
  if (typeof value === 'number') {
    if (format === 'currency') return `${value.toLocaleString('vi-VN')} đ`;
    if (format === 'percent') return `${value.toLocaleString('vi-VN')}%`;
    return value.toLocaleString('vi-VN');
  }
  return String(value);
}

function sheetCsv(sheet: ReportExportSheet): string {
  const header = sheet.columns.map((column) => escapeCsvCell(column.label)).join(',');
  const lines = [header, ...sheet.rows.map((row) => sheet.columns
    .map((column) => escapeCsvCell(formatCell(row[column.key], column.format)))
    .join(','))];
  return `\uFEFF${lines.join('\r\n')}`;
}

function renderPdf(document: ReportExportDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36, bufferPages: true });
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((done, fail) => {
      doc.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
      doc.on('end', () => done(Buffer.concat(chunks)));
      doc.on('error', fail);
    });
    const fonts = registerVietnameseFonts(doc);
    const left = 36;
    const pageWidth = 523;
    let y = 40;

    fonts.setBold().fontSize(15).fillColor('#0f172a').text(fonts.safeText(document.workshopName), left, y, { width: pageWidth });
    y += 23;
    fonts.setBold().fontSize(12).fillColor('#1d4ed8').text(fonts.safeText(document.title), left, y, { width: pageWidth });
    y += 20;
    fonts.setRegular().fontSize(8).fillColor('#475569')
      .text(fonts.safeText(`Kỳ báo cáo: ${document.period.startDate} đến ${document.period.endDate} · Múi giờ ${document.period.timezone}`), left, y, { width: pageWidth });
    y += 13;
    fonts.setRegular().fontSize(8).text(fonts.safeText(`Thời điểm xuất: ${new Date(document.generatedAt).toLocaleString('vi-VN')}`), left, y, { width: pageWidth });
    y += 20;

    const kpiWidth = 254;
    document.kpis.forEach((kpi, index) => {
      const x = left + (index % 2) * (kpiWidth + 14);
      if (index > 0 && index % 2 === 0) y += 43;
      doc.roundedRect(x, y, kpiWidth, 37, 4).fillAndStroke('#f8fafc', '#cbd5e1');
      fonts.setRegular().fontSize(7).fillColor('#475569').text(fonts.safeText(kpi.label), x + 8, y + 6, { width: kpiWidth - 16, height: 9, ellipsis: true });
      fonts.setBold().fontSize(10).fillColor('#0f172a').text(fonts.safeText(formatCell(kpi.value)), x + 8, y + 18, { width: kpiWidth - 16, height: 13, ellipsis: true });
      if (index % 2 === 1 || index === document.kpis.length - 1) y += 43;
    });
    y += 4;

    const drawTableHeader = (sheet: ReportExportSheet, top: number, widths: number[]) => {
      doc.rect(left, top, pageWidth, 22).fill('#1e40af');
      let x = left;
      sheet.columns.forEach((column, index) => {
        fonts.setBold().fontSize(7).fillColor('#ffffff').text(fonts.safeText(column.label), x + 4, top + 7, { width: widths[index] - 8, height: 10, ellipsis: true, lineBreak: false });
        x += widths[index];
      });
      return top + 22;
    };

    for (const sheet of document.sheets) {
      if (y > 700) { doc.addPage(); y = 42; }
      fonts.setBold().fontSize(10).fillColor('#0f172a').text(fonts.safeText(sheet.title), left, y, { width: pageWidth });
      y += 16;
      const widths = sheet.columns.map(() => pageWidth / Math.max(sheet.columns.length, 1));
      y = drawTableHeader(sheet, y, widths);
      for (const row of sheet.rows) {
        if (y + 20 > 770) {
          doc.addPage();
          y = 42;
          fonts.setBold().fontSize(9).fillColor('#0f172a').text(fonts.safeText(`${sheet.title} (tiếp theo)`), left, y, { width: pageWidth });
          y += 15;
          y = drawTableHeader(sheet, y, widths);
        }
        let x = left;
        const rowHeight = 20;
        sheet.columns.forEach((column, index) => {
          const width = widths[index];
          doc.rect(x, y, width, rowHeight).strokeColor('#cbd5e1').lineWidth(0.35).stroke();
          fonts.setRegular().fontSize(7).fillColor('#1e293b')
            .text(fonts.safeText(formatCell(row[column.key], column.format)), x + 4, y + 6, { width: width - 8, height: 9, ellipsis: true, lineBreak: false });
          x += width;
        });
        y += rowHeight;
      }
      y += 15;
    }

    if (document.warnings.length) {
      if (y > 740) { doc.addPage(); y = 42; }
      fonts.setBold().fontSize(8).fillColor('#b45309').text(fonts.safeText('Lưu ý dữ liệu'), left, y, { width: pageWidth });
      y += 12;
      for (const warning of document.warnings) {
        fonts.setRegular().fontSize(7).fillColor('#92400e').text(fonts.safeText(`• ${warning}`), left, y, { width: pageWidth });
        y = doc.y + 3;
      }
    }

    const pages = doc.bufferedPageRange();
    for (let index = 0; index < pages.count; index += 1) {
      doc.switchToPage(index);
      fonts.setRegular().fontSize(7).fillColor('#64748b')
        .text(fonts.safeText(`Trang ${index + 1} / ${pages.count} · ${REPORT_DISCLAIMER}`), left, 805, { width: pageWidth, align: 'center', lineBreak: false });
    }
    doc.end();
    finished.then(resolve, reject);
  });
}

class ReportExportService {
  async exportReport(input: unknown, actor: ExportActor) {
    const raw = input && typeof input === 'object' ? input as Record<string, unknown> : {};
    let scope = String(raw.scope ?? 'unknown');
    let format: ExportFormat = raw.format === 'pdf' || raw.format === 'json' ? raw.format : 'csv';
    let rowCount = 0;
    let failureCode: string | null = null;
    let durationMs = 0;
    let fileSizeBytes = 0;
    let truncated = false;
    let resolvedPeriod: ReportExportDocument['period'] | null = null;
    let status: AuditStatus = AuditStatus.SUCCESS;
    const startedAt = Date.now();
    try {
      const query = validateReportQuery<ExportQuery>(reportExportQuerySchema, input);
      scope = query.scope;
      format = query.format;
      const loaded = await loadExportData(query);
      const period = parseReportDateRange(query.startDate, query.endDate);
      let workshopName = 'Car Service Center';
      try {
        workshopName = (await systemConfigService.getWorkshopConfig()).workshopName || workshopName;
      } catch {
        // Report generation remains available if workshop configuration is temporarily unavailable.
      }
      const document = buildDocument(query, loaded.data, workshopName, {
        startDate: period.startDate,
        endDate: period.endDate,
        timezone: period.timezone,
      }, loaded.truncated, actor.permissions ?? []);
      const selectedSheet = query.table
        ? document.sheets.find((sheet) => sheet.key === query.table || sheet.name === query.table)
        : document.sheets[0];
      if (format === 'csv' && !selectedSheet) {
        throw new ReportError(400, 'INVALID_REPORT_TABLE', 'Không tìm thấy bảng dữ liệu cần xuất.');
      }
      truncated = document.truncated;
      rowCount = format === 'csv' ? selectedSheet!.rows.length : document.totalRows;
      const buffer = format === 'json'
        ? Buffer.from(JSON.stringify(document), 'utf8')
        : format === 'pdf'
          ? await renderPdf(document)
          : Buffer.from(sheetCsv(selectedSheet!), 'utf8');
      fileSizeBytes = buffer.byteLength;
      durationMs = Date.now() - startedAt;
      resolvedPeriod = document.period;
      return {
        buffer,
        contentType: format === 'csv' ? 'text/csv; charset=utf-8' : format === 'pdf' ? 'application/pdf' : 'application/json; charset=utf-8',
        fileName: `bao-cao-${query.scope}-${new Date().toISOString().slice(0, 10)}.${format === 'json' ? 'json' : format}`,
        rowCount,
        truncated,
        format,
        payload: format === 'json' ? document : undefined,
      };
    } catch (error) {
      status = AuditStatus.FAILURE;
      failureCode = error instanceof ReportError ? error.errorCode : 'REPORT_EXPORT_FAILED';
      throw error;
    } finally {
      durationMs ||= Date.now() - startedAt;
      await auditLogService.recordSafe({
        userId: actor.id ?? null,
        actorEmail: actor.email ?? null,
        actorRole: actor.roles?.[0] ?? null,
        module: 'ANALYTICS_AI',
        action: AuditAction.EXPORT,
        entityType: 'OPERATIONAL_REPORT',
        entityKey: `${scope}:${format}`,
        status,
        errorCode: failureCode,
        summary: status === AuditStatus.SUCCESS
          ? `Xuất báo cáo ${scope} (${format}) thành công${truncated ? ' · đã giới hạn 5.000 dòng' : ''}`
          : `Xuất báo cáo ${scope} (${format}) thất bại`,
        afterData: {
          scope,
          format,
          period: resolvedPeriod,
          actorRoles: actor.roles ?? [],
          durationMs,
          fileSizeBytes,
          rowCount,
          truncated,
          filters: { startDate: raw.startDate, endDate: raw.endDate, table: raw.table },
        },
      });
    }
  }
}

export const reportExportService = new ReportExportService();

export type ReportTab = 'executive' | 'financial' | 'operations' | 'inventory' | 'quality-warranty';
export type ReportScope = 'executive' | 'financial' | 'operations' | 'services' | 'inventory' | 'workshop' | 'workforce' | 'quality-warranty' | 'quality' | 'warranty';
export type ReportBasis = 'cash' | 'accrual';
export type ReportGranularity = 'day' | 'week' | 'month';
export interface ReportFilters {
  tab: ReportTab;
  startDate: string;
  endDate: string;
  basis: ReportBasis;
  granularity: ReportGranularity;
}

export interface ReportPeriod {
  startDate: string;
  endDate: string;
  timezone: 'Asia/Ho_Chi_Minh';
}

export interface ApiEnvelope<T> {
  success: boolean;
  code: number;
  message?: string;
  data: T;
  timestamp: string;
}

export interface ExecutiveData {
  period: ReportPeriod;
  generatedAt: string;
  kpis: {
    revenue: { value: number; comparison: null | { previousRevenue: number; deltaAmount: number; deltaPercent: number | null }; basis: ReportBasis };
    paidInvoices: { value: number };
    completedWorkOrders: { value: number; previousPeriodValue: number | null; delta: number | null };
    averageCycleTimeHours: number | null;
    inventory: { lowStockCount: number; outOfStockCount: number; estimatedCostValue: number };
    quality: { overallPassRate: number | null; reworkRate: number | null; qcRecordCount: number };
    warranty: { workOrderCount: number; netWarrantyPartCost: number; unattributedJobCount: number };
    openReceivables: { invoiceCount: number; amountDue: number };
  };
  coverage: {
    cycleTime: { measuredCount: number; totalCompletedCount: number };
    quality: { recordsWithItems: number; recordsWithoutItems: number };
    warrantyAttribution: { attributedTechnicianCount: number; unattributedWarrantyJobCount: number };
  };
  dataQuality: { warnings: string[] };
  customerRetention?: { totalCustomersInPeriod: number; returningCustomers: number; returningRate: number | null };
}

export interface FinancialData {
  period: ReportPeriod;
  basis: ReportBasis;
  revenue: {
    total: number;
    paidInvoiceCount: number;
    averageOrderValue: number | null;
    series: Array<{ date: string; revenue: number; invoiceCount: number }>;
    comparison: null | { previousRevenue: number; deltaAmount: number; deltaPercent: number | null };
  };
  quotations: { approvedCount: number; rejectedCount: number; decidedCount: number; approvalRate: number | null };
  receivables: {
    openInvoiceCount: number;
    amountDue: number;
    rows: Array<{ invoiceId: number; invoiceNumber: string; workOrderId: number; amountDue: number; issuedAt: string | null; ageDays: number | null; ageBucket: string }>;
    meta: { page: number; limit: number; total: number; totalPages: number };
  };
  paymentMethodMix: Array<{ paymentMethod: string; totalAmount: number; paymentCount: number }>;
  revenueByLineType?: Array<{ lineType: string; totalAmount: number; lineCount: number }>;
  dailyPaymentReconciliation?: Array<{ date: string; cash: number; card: number; qrTransfer: number; total: number }>;
}

export interface ServicesData {
  period: ReportPeriod;
  totalServiceCount: number;
  rows: Array<{ serviceId: number | null; serviceName: string; count: number; sharePercent: number | null }>;
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface WorkshopData {
  period: ReportPeriod;
  funnel: Array<{ status: string; count: number }>;
  completedWorkOrders: number;
  cycleTimeHours: number | null;
  cycleTimeCoverage: { measuredCount: number; totalCompletedCount: number };
}

export interface WorkforceData {
  period: ReportPeriod;
  technicians: Array<{ technicianId: number; technicianName: string; completedJobs: number; actualHours: number; actualHoursCoverageCount: number; equalSplitFallbackCount: number }>;
  technicianMeta: { page: number; limit: number; total: number; totalPages: number };
  advisors: Array<{ advisorId: number | null; advisorName: string; completedWorkOrders: number; activeWorkOrders: number }>;
  jobCoverage: { completedJobCount: number; unassignedCompletedJobs: number; jobsWithActualHours: number };
}

export interface InventoryData {
  period: ReportPeriod;
  snapshot: { totalActiveSkus: number; lowStockCount: number; outOfStockCount: number; estimatedCostValue: number };
  items: Array<{ id: number; sku: string; name: string; categoryId: number; categoryName: string; onHand: number; reorderLevel: number; deficit: number; averageCost: number; estimatedValue: number }>;
  itemMeta: { page: number; limit: number; total: number; totalPages: number };
  movementSummary: { issuedQuantity: number; returnedQuantity: number; netIssuedQuantity: number; netIssuedCost: number; receivedQuantity: number };
  topConsumedItems: Array<{ itemId: number; sku: string; name: string; categoryId: number; categoryName: string; issuedQuantity: number; returnedQuantity: number; netIssuedQuantity: number; netIssuedCost: number; receivedQuantity: number }>;
  periodLedgerSummary?: Array<{ itemId: number; sku: string; name: string; openingOnHand: number; receiptQty: number; issueQty: number; returnQty: number; adjustmentQty: number; netChange: number; closingOnHand: number; reconciled: boolean }>;
}

export interface QualityData {
  period: ReportPeriod;
  metrics: { qcRecordCount: number; passedRecordCount: number; failedRecordCount: number; overallPassRate: number | null; completedJobCount: number; reworkJobCount: number; reworkRate: number | null };
  failureGrouping: 'item' | 'template';
  topFailures: Array<{ label: string; count: number }>;
  coverage: { recordsWithItems: number; recordsWithoutItems: number };
}

export interface WarrantyData {
  period: ReportPeriod;
  metrics: { warrantyWorkOrderCount: number; warrantyJobCount: number; warrantyPartQuantity: number; netWarrantyPartCost: number; unattributedWarrantyJobCount: number };
  groupBy: 'TECHNICIAN' | 'CATEGORY' | 'PART';
  rows: Array<Record<string, string | number | null>>;
  meta: { page: number; limit: number; total: number; totalPages: number };
  attribution: {
    rule: string;
    unattributedCount: number;
    technicianRows: Array<{ technicianId: number; technicianName: string; warrantyJobCount: number }>;
  };
  coverage: { workOrdersWithWarrantyJob: number; workOrdersWithoutFlaggedWarrantyJob: number };
}

export interface OperationsData {
  services: ServicesData;
  workshop: WorkshopData;
  workforce: WorkforceData;
}

export interface QualityWarrantyData {
  quality: QualityData;
  warranty: WarrantyData;
}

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
  rows: Array<Record<string, string | number | null>>;
}
export interface ReportExportDocument {
  title: string;
  scope: ReportScope;
  period: { startDate: string; endDate: string; timezone: string };
  generatedAt: string;
  workshopName: string;
  kpis: Array<{ label: string; value: string | number | null; detail?: string }>;
  sheets: ReportExportSheet[];
  warnings: string[];
  totalRows: number;
  truncated: boolean;
}

export type ReportExportJobStatus = 'queued' | 'processing' | 'completed' | 'failed';
export interface ReportExportJob {
  id: string;
  status: ReportExportJobStatus;
  scope: string;
  format: 'csv' | 'pdf' | 'json';
  requestedAt: string;
  expiresAt: string;
  fileName: string;
  rowCount?: number;
  truncated?: boolean;
  errorMessage?: string;
}

export type ReportData = ExecutiveData | FinancialData | OperationsData | InventoryData | QualityWarrantyData;
export type ReportLoadState =
  | { status: 'loading' }
  | { status: 'empty'; tab: ReportTab; data: ReportData }
  | { status: 'error'; message: string }
  | { status: 'data'; tab: ReportTab; data: ReportData };

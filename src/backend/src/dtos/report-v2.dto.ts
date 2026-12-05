import Joi from 'joi';
import { ReportError, type ReportGranularity } from '../services/reports/report-date.util';

const dateOnly = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);
const pageFields = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(25),
  sortDir: Joi.string().valid('asc', 'desc').default('desc'),
};
const commonFields = {
  startDate: dateOnly.optional(),
  endDate: dateOnly.optional(),
  granularity: Joi.string().valid('day', 'week', 'month').default('day'),
  compare: Joi.string().valid('none', 'previous').default('none'),
  ...pageFields,
};

export const executiveReportQuerySchema = Joi.object({ ...commonFields });
export const financialReportQuerySchema = Joi.object({
  ...commonFields,
  basis: Joi.string().valid('cash', 'accrual').default('cash'),
  sortBy: Joi.string().valid('date', 'totalRevenue', 'invoiceCount', 'amountDue').default('date'),
});
export const servicesReportQuerySchema = Joi.object({
  ...commonFields,
  serviceId: Joi.number().integer().positive(),
  categoryId: Joi.number().integer().positive(),
  sortBy: Joi.string().valid('serviceName', 'count', 'share').default('count'),
});
export const inventoryReportQuerySchema = Joi.object({
  ...commonFields,
  sku: Joi.string().max(50),
  categoryId: Joi.number().integer().positive(),
  sortBy: Joi.string().valid('sku', 'name', 'onHand', 'deficit', 'estimatedValue').default('deficit'),
});
export const workshopReportQuerySchema = Joi.object({
  ...commonFields,
  status: Joi.string().valid(
    'DRAFT', 'IN_PLANNING', 'PENDING_APPROVAL', 'APPROVED', 'IN_PROGRESS',
    'BILLING_REQUESTED', 'FINANCIAL_CLEARED', 'RELEASED', 'CLOSED', 'CANCELLED'
  ),
});
export const workforceReportQuerySchema = Joi.object({
  ...commonFields,
  technicianId: Joi.number().integer().positive(),
  advisorId: Joi.number().integer().positive(),
  sortBy: Joi.string().valid('technicianName', 'completedJobs', 'actualHours', 'advisorName', 'workOrderCount').default('completedJobs'),
});
export const qualityReportQuerySchema = Joi.object({
  ...commonFields,
  groupBy: Joi.string().valid('item', 'template').default('item'),
});
export const warrantyReportV2QuerySchema = Joi.object({
  ...commonFields,
  groupBy: Joi.string().valid('TECHNICIAN', 'CATEGORY', 'PART').default('PART'),
  categoryId: Joi.number().integer().positive(),
  technicianId: Joi.number().integer().positive(),
  sku: Joi.string().max(50),
});
export const reportExportQuerySchema = Joi.object({
  ...commonFields,
  scope: Joi.string().valid(
    'executive', 'financial', 'operations', 'services', 'inventory', 'workshop', 'workforce',
    'quality-warranty', 'quality', 'warranty'
  ).required(),
  format: Joi.string().valid('csv', 'pdf', 'json').default('csv'),
  basis: Joi.string().valid('cash', 'accrual'),
  groupBy: Joi.string().valid('item', 'template', 'TECHNICIAN', 'CATEGORY', 'PART'),
  serviceId: Joi.number().integer().positive(),
  categoryId: Joi.number().integer().positive(),
  sku: Joi.string().max(50),
  status: Joi.string().valid(
    'DRAFT', 'IN_PLANNING', 'PENDING_APPROVAL', 'APPROVED', 'IN_PROGRESS',
    'BILLING_REQUESTED', 'FINANCIAL_CLEARED', 'RELEASED', 'CLOSED', 'CANCELLED'
  ),
  technicianId: Joi.number().integer().positive(),
  advisorId: Joi.number().integer().positive(),
  sortBy: Joi.string().max(50),
  table: Joi.string().valid(
    'rows', 'executiveSummary', 'items', 'topConsumedItems', 'periodLedgerSummary',
    'receivables', 'series', 'paymentMethodMix', 'revenueByLineType', 'dailyPaymentReconciliation',
    'services', 'funnel', 'technicians', 'advisors', 'topFailures', 'warrantyRows', 'technicianRows',
    'categoryRows', 'partRows'
  ),
});

export type ReportQuery = {
  startDate?: string;
  endDate?: string;
  granularity: ReportGranularity;
  compare: 'none' | 'previous';
  page: number;
  limit: number;
  sortDir: 'asc' | 'desc';
  [key: string]: unknown;
};

export function validateReportQuery<T extends ReportQuery>(schema: Joi.ObjectSchema, input: unknown): T {
  const { error, value } = schema.validate(input, {
    abortEarly: false,
    convert: true,
    stripUnknown: { objects: true },
  });
  if (error) {
    throw new ReportError(400, 'INVALID_REPORT_FILTER', 'Bộ lọc báo cáo không hợp lệ.', {
      fields: error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      })),
    });
  }
  return value as T;
}

import { JobStatus, MovementType, QcResult, WorkOrderStatus, WorkOrderType } from '@prisma/client';
import prisma from '../../utils/prisma';
import {
  qualityReportQuerySchema,
  warrantyReportV2QuerySchema,
  validateReportQuery,
  type ReportQuery,
} from '../../dtos/report-v2.dto';
import { parseReportDateRange } from './report-date.util';
import { reportCacheTtl, withReportCache } from './report-cache.util';
import { attributeWarrantyJobs, calculateRate, calculateStockMovementTotals } from './report-calculation.util';

const EXCLUDED_WO_STATUSES: WorkOrderStatus[] = [WorkOrderStatus.DRAFT, WorkOrderStatus.CANCELLED];
const DONE_JOB_STATUSES: JobStatus[] = [JobStatus.COMPLETED, JobStatus.PASSED];
type QualityQuery = ReportQuery & { groupBy: 'item' | 'template' };
type WarrantyQuery = ReportQuery & {
  groupBy: 'TECHNICIAN' | 'CATEGORY' | 'PART';
  categoryId?: number;
  technicianId?: number;
  sku?: string;
};

function asNumber(value: unknown): number {
  return Number(value ?? 0);
}

export function buildWarrantyWorkOrderFilter(startUtc: Date, endExclusiveUtc: Date) {
  return {
    created_at: { gte: startUtc, lt: endExclusiveUtc },
    status: { notIn: EXCLUDED_WO_STATUSES },
    OR: [
      { order_type: WorkOrderType.WARRANTY },
      {
        order_type: WorkOrderType.MIXED,
        services: {
          some: {
            jobs: {
              some: {
                OR: [{ is_warranty: true }, { parts: { some: { is_warranty: true } } }],
              },
            },
          },
        },
      },
    ],
  };
}

function paginate<T>(rows: T[], page: number, limit: number) {
  const start = (page - 1) * limit;
  return {
    rows: rows.slice(start, start + limit),
    meta: { page, limit, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / limit)) },
  };
}

class QualityWarrantyReportService {
  async getQualityReport(input: unknown, options?: { includeAllFailures?: boolean }) {
    const query = validateReportQuery<QualityQuery>(qualityReportQuerySchema, input);
    const period = parseReportDateRange(query.startDate, query.endDate);
    const loadReport = async () => {
      const [records, completedJobCount, reworkJobCount] = await Promise.all([
        prisma.qcRecord.findMany({
          where: { created_at: { gte: period.startUtc, lt: period.endExclusiveUtc } },
          select: {
            id: true,
            overall_result: true,
            template: { select: { name: true } },
            items: {
              select: {
                item_name: true,
                result: true,
                template_item_id: true,
                template_item: { select: { name: true } },
              },
            },
          },
        }),
        prisma.job.count({
          where: { status: { in: DONE_JOB_STATUSES }, completed_at: { gte: period.startUtc, lt: period.endExclusiveUtc } },
        }),
        prisma.job.count({
          where: {
            is_rework: true,
            status: { in: DONE_JOB_STATUSES },
            completed_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
          },
        }),
      ]);

      const passedRecords = records.filter((record) => record.overall_result === QcResult.PASS).length;
      const failedItems = records.flatMap((record) => record.items
        .filter((item) => item.result === QcResult.FAIL)
        .map((item) => ({
          itemName: item.item_name,
          templateName: record.template?.name ?? 'Không rõ mẫu kiểm tra',
          templateItemName: item.template_item?.name ?? item.item_name,
          templateItemId: item.template_item_id,
        })));
      const failureCounts = new Map<string, { key: string; label: string; count: number }>();
      for (const item of failedItems) {
        const key = query.groupBy === 'item'
          ? `item:${item.itemName}`
          : `template:${item.templateName}`;
        const label = query.groupBy === 'item' ? item.itemName : item.templateName;
        const current = failureCounts.get(key) ?? { key, label, count: 0 };
        current.count += 1;
        failureCounts.set(key, current);
      }
      const failures = Array.from(failureCounts.values())
        .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, 'vi'))
        .slice(0, options?.includeAllFailures ? 5000 : 10);

      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        metrics: {
          qcRecordCount: records.length,
          passedRecordCount: passedRecords,
          failedRecordCount: records.length - passedRecords,
          overallPassRate: calculateRate(passedRecords, records.length),
          completedJobCount,
          reworkJobCount,
          reworkRate: calculateRate(reworkJobCount, completedJobCount),
        },
        failureGrouping: query.groupBy,
        topFailures: failures.map(({ label, count }) => ({ label, count })),
        coverage: {
          recordsWithItems: records.filter((record) => record.items.length > 0).length,
          recordsWithoutItems: records.filter((record) => record.items.length === 0).length,
        },
      };
    };
    return options?.includeAllFailures
      ? loadReport()
      : withReportCache('quality', query, reportCacheTtl('quality', period.isClosedHistorical), loadReport);
  }

  async getWarrantyReport(input: unknown, options?: { exportLimit?: number }) {
    const query = validateReportQuery<WarrantyQuery>(warrantyReportV2QuerySchema, input);
    const limit = options?.exportLimit
      ? Math.min(5000, Math.max(1, Math.floor(options.exportLimit)))
      : query.limit;
    const period = parseReportDateRange(query.startDate, query.endDate);
    const loadReport = async () => {
      const workOrders = await prisma.workOrder.findMany({
        where: buildWarrantyWorkOrderFilter(period.startUtc, period.endExclusiveUtc),
        select: {
          id: true,
          wo_number: true,
          order_type: true,
          services: {
            select: {
              jobs: {
                where: { OR: [{ is_warranty: true }, { parts: { some: { is_warranty: true } } }] },
                select: {
                  id: true,
                  original_job_id: true,
                  is_warranty: true,
                  parts: {
                    where: {
                      is_warranty: true,
                      ...(query.sku || query.categoryId ? {
                        item: {
                          ...(query.sku ? { sku: { contains: query.sku } } : {}),
                          ...(query.categoryId ? { part_category_id: query.categoryId } : {}),
                        },
                      } : {}),
                    },
                    select: {
                      id: true,
                      item: {
                        select: {
                          sku: true,
                          part_category: { select: { id: true, name: true } },
                          brand: { select: { name: true } },
                        },
                      },
                      movements: {
                        where: {
                          movement_type: { in: [MovementType.ISSUE, MovementType.RETURN] },
                          created_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
                        },
                        select: { movement_type: true, quantity: true, unit_cost: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const warrantyJobEntries = workOrders.flatMap((workOrder) => workOrder.services.flatMap((service) =>
        service.jobs.map((job) => ({ workOrderId: workOrder.id, job }))));
      const warrantyJobs = warrantyJobEntries.map((entry) => entry.job);
      const originalJobIds = Array.from(new Set(warrantyJobs
        .map((job) => job.original_job_id)
        .filter((id): id is number => id !== null)));
      const originalJobs = originalJobIds.length
        ? await prisma.job.findMany({
            where: { id: { in: originalJobIds } },
            include: {
              labours: {
                include: { employee: { select: { id: true, full_name: true } } },
              },
            },
          })
        : [];
      const attribution = attributeWarrantyJobs(
        warrantyJobs.map((job) => ({ id: job.id, originalJobId: job.original_job_id })),
        originalJobs.map((job) => ({
          id: job.id,
          labours: job.labours.map((labour) => ({
            employeeId: labour.employee_id,
            employeeName: labour.employee?.full_name ?? null,
          })),
        }))
      );

      const technicianRows = attribution.technicians
        .filter((row) => !query.technicianId || row.technicianId === query.technicianId)
        .sort((left, right) => right.warrantyJobCount - left.warrantyJobCount || left.technicianName.localeCompare(right.technicianName, 'vi'));

      const categoryMap = new Map<number, { categoryId: number; categoryName: string; partCount: number; netCost: number }>();
      const partMap = new Map<string, { sku: string; categoryName: string; brandName: string | null; quantity: number; netCost: number }>();
      let netWarrantyPartCost = 0;
      let warrantyPartCount = 0;
      for (const job of warrantyJobs) {
        for (const part of job.parts) {
          const movements = part.movements.map((movement) => ({
            movementType: movement.movement_type,
            quantity: movement.quantity.toString(),
            unitCost: movement.unit_cost.toString(),
          }));
          const totals = calculateStockMovementTotals(movements);
          netWarrantyPartCost += totals.netIssuedCost;
          warrantyPartCount += totals.netIssuedQuantity;
          const categoryId = part.item.part_category.id;
          const categoryName = part.item.part_category.name;
          const category = categoryMap.get(categoryId) ?? { categoryId, categoryName, partCount: 0, netCost: 0 };
          category.partCount += totals.netIssuedQuantity;
          category.netCost += totals.netIssuedCost;
          categoryMap.set(categoryId, category);
          const existingPart = partMap.get(part.item.sku) ?? {
            sku: part.item.sku,
            categoryName,
            brandName: part.item.brand?.name ?? null,
            quantity: 0,
            netCost: 0,
          };
          existingPart.quantity += totals.netIssuedQuantity;
          existingPart.netCost += totals.netIssuedCost;
          partMap.set(part.item.sku, existingPart);
        }
      }

      const categoryRows = Array.from(categoryMap.values()).sort((left, right) => right.netCost - left.netCost);
      const partRows = Array.from(partMap.values()).sort((left, right) => right.netCost - left.netCost);
      const groupedRows: Array<Record<string, unknown>> = query.groupBy === 'TECHNICIAN' ? technicianRows
        : query.groupBy === 'CATEGORY' ? categoryRows
          : partRows;
      const page = paginate(groupedRows, query.page, limit);
      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        metrics: {
          warrantyWorkOrderCount: workOrders.length,
          warrantyJobCount: warrantyJobs.length,
          warrantyPartQuantity: warrantyPartCount,
          netWarrantyPartCost,
          unattributedWarrantyJobCount: attribution.unattributedCount,
        },
        groupBy: query.groupBy,
        rows: page.rows,
        meta: page.meta,
        attribution: {
          rule: 'Số ca bảo hành theo kỹ thuật viên chỉ tính từ kỹ thuật viên thực hiện công việc gốc; các ca thiếu công việc gốc hoặc chưa phân công sẽ không quy trách nhiệm.',
          unattributedCount: attribution.unattributedCount,
          technicianRows,
        },
        coverage: {
          workOrdersWithWarrantyJob: new Set(warrantyJobEntries.map((entry) => entry.workOrderId)).size,
          workOrdersWithoutFlaggedWarrantyJob: workOrders.filter((workOrder) => workOrder.services.every((service) => service.jobs.length === 0)).length,
        },
      };
    };
    return options?.exportLimit
      ? loadReport()
      : withReportCache('warranty-v2', query, reportCacheTtl('warranty', period.isClosedHistorical), loadReport);
  }
}

export const qualityWarrantyReportService = new QualityWarrantyReportService();

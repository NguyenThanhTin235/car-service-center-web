import { Prisma, WorkOrderStatus } from '@prisma/client';
import prisma from '../../utils/prisma';
import { executiveReportQuerySchema, validateReportQuery, type ReportQuery } from '../../dtos/report-v2.dto';
import { parseReportDateRange } from './report-date.util';
import { reportCacheTtl, withReportCache } from './report-cache.util';
import { financialReportService } from './financial-report.service';
import { operationsReportService } from './operations-report.service';
import { inventoryReportService } from './inventory-report.service';
import { qualityWarrantyReportService } from './quality-warranty-report.service';
import { calculateRate } from './report-calculation.util';

type ExecutiveQuery = ReportQuery;

class ExecutiveReportService {
  async getExecutiveReport(input: unknown) {
    const query = validateReportQuery<ExecutiveQuery>(executiveReportQuerySchema, input);
    const period = parseReportDateRange(query.startDate, query.endDate);
    return withReportCache('executive', query, reportCacheTtl('executive', period.isClosedHistorical), async () => {
      const baseQuery = {
        startDate: period.startDate,
        endDate: period.endDate,
        granularity: query.granularity,
        compare: query.compare,
        page: 1,
        limit: 10,
        sortDir: query.sortDir,
      };
      const [financial, workshop, inventory, quality, warranty, previousWorkshop, retentionRows] = await Promise.all([
        financialReportService.getFinancialReport({ ...baseQuery, basis: 'cash' }),
        operationsReportService.getWorkshopReport(baseQuery),
        inventoryReportService.getInventoryReport(baseQuery),
        qualityWarrantyReportService.getQualityReport({ ...baseQuery, groupBy: 'item' }),
        qualityWarrantyReportService.getWarrantyReport({ ...baseQuery, groupBy: 'PART' }),
        query.compare === 'previous'
          ? operationsReportService.getWorkshopReport({
              ...baseQuery,
              startDate: period.previousPeriod.startDate,
              endDate: period.previousPeriod.endDate,
              compare: 'none',
            })
          : Promise.resolve(null),
        prisma.$queryRaw<Array<{ total_customers: bigint | number; returning_customers: bigint | number }>>(Prisma.sql`
          SELECT COUNT(DISTINCT current_wo.customer_id) AS total_customers,
                 COUNT(DISTINCT CASE WHEN EXISTS (
                   SELECT 1 FROM work_orders prior_wo
                   WHERE prior_wo.customer_id = current_wo.customer_id
                     AND prior_wo.status NOT IN (${WorkOrderStatus.DRAFT}, ${WorkOrderStatus.CANCELLED})
                     AND prior_wo.created_at < ${period.startUtc}
                 ) THEN current_wo.customer_id ELSE NULL END) AS returning_customers
          FROM work_orders current_wo
          WHERE current_wo.status NOT IN (${WorkOrderStatus.DRAFT}, ${WorkOrderStatus.CANCELLED})
            AND current_wo.customer_id IS NOT NULL
            AND current_wo.created_at >= ${period.startUtc} AND current_wo.created_at < ${period.endExclusiveUtc}
        `),
      ]);

      const completedDelta = previousWorkshop
        ? workshop.completedWorkOrders - previousWorkshop.completedWorkOrders
        : null;
      const totalCustomersInPeriod = Number(retentionRows[0]?.total_customers ?? 0);
      const returningCustomers = Number(retentionRows[0]?.returning_customers ?? 0);
      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        generatedAt: new Date().toISOString(),
        kpis: {
          revenue: {
            value: financial.revenue.total,
            comparison: financial.revenue.comparison,
            basis: financial.basis,
          },
          paidInvoices: { value: financial.revenue.paidInvoiceCount },
          completedWorkOrders: {
            value: workshop.completedWorkOrders,
            previousPeriodValue: previousWorkshop?.completedWorkOrders ?? null,
            delta: completedDelta,
          },
          averageCycleTimeHours: workshop.cycleTimeHours,
          inventory: {
            lowStockCount: inventory.snapshot.lowStockCount,
            outOfStockCount: inventory.snapshot.outOfStockCount,
            estimatedCostValue: inventory.snapshot.estimatedCostValue,
          },
          quality: {
            overallPassRate: quality.metrics.overallPassRate,
            reworkRate: quality.metrics.reworkRate,
            qcRecordCount: quality.metrics.qcRecordCount,
          },
          warranty: {
            workOrderCount: warranty.metrics.warrantyWorkOrderCount,
            netWarrantyPartCost: warranty.metrics.netWarrantyPartCost,
            unattributedJobCount: warranty.metrics.unattributedWarrantyJobCount,
          },
          openReceivables: {
            invoiceCount: financial.receivables.openInvoiceCount,
            amountDue: financial.receivables.amountDue,
          },
        },
        customerRetention: {
          totalCustomersInPeriod,
          returningCustomers,
          returningRate: calculateRate(returningCustomers, totalCustomersInPeriod),
        },
        coverage: {
          cycleTime: workshop.cycleTimeCoverage,
          quality: quality.coverage,
          warrantyAttribution: {
            attributedTechnicianCount: warranty.attribution.technicianRows.length,
            unattributedWarrantyJobCount: warranty.attribution.unattributedCount,
          },
        },
        dataQuality: {
          warnings: [
            ...(workshop.cycleTimeCoverage.measuredCount < workshop.cycleTimeCoverage.totalCompletedCount
              ? ['Một số lệnh hoàn tất thiếu mốc thời gian để tính chu kỳ.']
              : []),
            ...(warranty.attribution.unattributedCount > 0
              ? ['Một số ca bảo hành không có kỹ thuật viên từ công việc gốc; không gán cho KTV sửa bảo hành.']
              : []),
          ],
        },
      };
    });
  }
}

export const executiveReportService = new ExecutiveReportService();

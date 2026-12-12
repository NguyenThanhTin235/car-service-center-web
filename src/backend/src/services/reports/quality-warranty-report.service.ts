import { JobStatus, QcResult } from '@prisma/client';
import prisma from '../../utils/prisma';
import {
  qualityReportQuerySchema,
  validateReportQuery,
  type ReportQuery,
} from '../../dtos/report-v2.dto';
import { parseReportDateRange } from './report-date.util';
import { reportCacheTtl, withReportCache } from './report-cache.util';
import { calculateRate } from './report-calculation.util';

const DONE_JOB_STATUSES: JobStatus[] = [JobStatus.COMPLETED, JobStatus.PASSED];
type QualityQuery = ReportQuery & { groupBy: 'item' | 'template' };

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
}

export const qualityWarrantyReportService = new QualityWarrantyReportService();

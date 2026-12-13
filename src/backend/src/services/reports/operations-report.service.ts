import { JobStatus, Prisma, WorkOrderStatus } from '@prisma/client';
import prisma from '../../utils/prisma';
import {
  servicesReportQuerySchema,
  workshopReportQuerySchema,
  workforceReportQuerySchema,
  validateReportQuery,
  type ReportQuery,
} from '../../dtos/report-v2.dto';
import { parseReportDateRange } from './report-date.util';
import { reportCacheTtl, withReportCache } from './report-cache.util';
import { allocateActualHours, summarizeCycleTime } from './report-calculation.util';

const EXCLUDED_WO_STATUSES: WorkOrderStatus[] = [WorkOrderStatus.DRAFT, WorkOrderStatus.CANCELLED];

type ServiceQuery = ReportQuery & { serviceId?: number; categoryId?: number; sortBy: string };
type WorkshopQuery = ReportQuery & { status?: WorkOrderStatus };
type WorkforceQuery = ReportQuery & { technicianId?: number; advisorId?: number; sortBy: string };

function asNumber(value: unknown): number {
  return Number(value ?? 0);
}

function paginate<T>(rows: T[], page: number, limit: number) {
  const start = (page - 1) * limit;
  const pageRows = rows.slice(start, start + limit);
  return {
    rows: pageRows,
    meta: { page, limit, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / limit)) },
  };
}

class OperationsReportService {
  async getServicesReport(input: unknown, options?: { exportLimit?: number }) {
    const query = validateReportQuery<ServiceQuery>(servicesReportQuerySchema, input);
    const limit = options?.exportLimit
      ? Math.min(5000, Math.max(1, Math.floor(options.exportLimit)))
      : query.limit;
    const period = parseReportDateRange(query.startDate, query.endDate);
    const loadReport = async () => {
      const rows = await prisma.$queryRaw<Array<{ service_id: number | null; service_name: string; service_count: bigint | number }>>(Prisma.sql`
        SELECT ws.service_id,
               COALESCE(s.name, ws.name) AS service_name,
               COUNT(DISTINCT ws.id) AS service_count
        FROM wo_services ws
        INNER JOIN work_orders wo ON wo.id = ws.work_order_id
        LEFT JOIN services s ON s.id = ws.service_id
        WHERE wo.status NOT IN (${WorkOrderStatus.DRAFT}, ${WorkOrderStatus.CANCELLED})
          AND wo.created_at >= ${period.startUtc} AND wo.created_at < ${period.endExclusiveUtc}
          AND (${query.serviceId ?? null} IS NULL OR ws.service_id = ${query.serviceId ?? null})
          AND (${query.categoryId ?? null} IS NULL OR s.category_id = ${query.categoryId ?? null})
        GROUP BY ws.service_id, service_name
        ORDER BY service_count ${query.sortDir === 'asc' ? Prisma.raw('ASC') : Prisma.raw('DESC')}, service_name ASC
      `);
      const allRows = rows.map((row) => ({
        serviceId: row.service_id,
        serviceName: row.service_name,
        count: asNumber(row.service_count),
      }));
      const totalCount = allRows.reduce((sum, row) => sum + row.count, 0);
      const grouped = allRows.map((row) => ({
        ...row,
        sharePercent: totalCount > 0 ? Number(((row.count / totalCount) * 100).toFixed(1)) : null,
      }));
      const direction = query.sortDir === 'asc' ? 1 : -1;
      grouped.sort((left, right) => {
        if (query.sortBy === 'serviceName') return direction * left.serviceName.localeCompare(right.serviceName);
        if (query.sortBy === 'share') return direction * ((left.sharePercent ?? 0) - (right.sharePercent ?? 0));
        return direction * (left.count - right.count);
      });
      const result = paginate(grouped, query.page, limit);
      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        totalServiceCount: totalCount,
        rows: result.rows,
        meta: result.meta,
      };
    };
    return options?.exportLimit
      ? loadReport()
      : withReportCache('services', query, reportCacheTtl('services', period.isClosedHistorical), loadReport);
  }

  async getWorkshopReport(input: unknown) {
    const query = validateReportQuery<WorkshopQuery>(workshopReportQuerySchema, input);
    const period = parseReportDateRange(query.startDate, query.endDate);
    return withReportCache('workshop', query, reportCacheTtl('workshop', period.isClosedHistorical), async () => {
      const [funnelGroups, cycleRows] = await Promise.all([
        prisma.workOrder.groupBy({
          by: ['status'],
          where: {
            created_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
            ...(query.status ? { status: query.status } : {}),
          },
          _count: { id: true },
        }),
        prisma.$queryRaw<Array<{ id: number; created_at: Date; closed_at: Date | null; released_at: Date | null }>>(Prisma.sql`
          SELECT wo.id, wo.created_at, wo.closed_at, vr.released_at
          FROM work_orders wo
          LEFT JOIN vehicle_releases vr ON vr.work_order_id = wo.id
          WHERE wo.status IN (${WorkOrderStatus.RELEASED}, ${WorkOrderStatus.CLOSED})
            AND wo.status NOT IN (${WorkOrderStatus.DRAFT}, ${WorkOrderStatus.CANCELLED})
            AND ((vr.released_at >= ${period.startUtc} AND vr.released_at < ${period.endExclusiveUtc})
              OR (vr.id IS NULL AND wo.closed_at >= ${period.startUtc} AND wo.closed_at < ${period.endExclusiveUtc}))
        `),
      ]);
      const cycleTime = summarizeCycleTime(cycleRows.map((row) => ({
        createdAt: row.created_at,
        releasedAt: row.released_at,
        closedAt: row.closed_at,
      })));
      const statusCounts = funnelGroups.map((row) => ({ status: row.status, count: row._count.id }));
      const completedInPeriod = cycleTime.totalCompletedCount;
      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        funnel: statusCounts,
        completedWorkOrders: completedInPeriod,
        cycleTimeHours: cycleTime.cycleTimeHours,
        cycleTimeCoverage: { measuredCount: cycleTime.measuredCount, totalCompletedCount: completedInPeriod },
      };
    });
  }

  async getWorkforceReport(input: unknown, options?: { exportLimit?: number }) {
    const query = validateReportQuery<WorkforceQuery>(workforceReportQuerySchema, input);
    const limit = options?.exportLimit
      ? Math.min(5000, Math.max(1, Math.floor(options.exportLimit)))
      : query.limit;
    const period = parseReportDateRange(query.startDate, query.endDate);
    const loadReport = async () => {
      const [jobs, advisorRows, activeAdvisorRows] = await Promise.all([
        prisma.job.findMany({
          where: {
            status: { in: [JobStatus.COMPLETED, JobStatus.PASSED] },
            completed_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
          },
          select: {
            id: true,
            actual_hours: true,
            labours: {
              select: {
                employee_id: true,
                estimated_hours: true,
                employee: { select: { id: true, full_name: true } },
              },
            },
          },
        }),
        prisma.workOrder.groupBy({
          by: ['advisor_id'],
          where: {
            status: { in: [WorkOrderStatus.RELEASED, WorkOrderStatus.CLOSED] },
            closed_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
            ...(query.advisorId ? { advisor_id: query.advisorId } : {}),
          },
          _count: { _all: true },
        }),
        prisma.workOrder.groupBy({
          by: ['advisor_id'],
          where: {
            status: { notIn: EXCLUDED_WO_STATUSES },
            ...(query.advisorId ? { advisor_id: query.advisorId } : {}),
          },
          _count: { _all: true },
        }),
      ]);

      const employees = new Map<number, { technicianId: number; technicianName: string; completedJobs: Set<number>; actualHours: number; jobsWithHours: Set<number>; equalSplitJobs: Set<number> }>();
      for (const job of jobs) {
        const labourRows = job.labours.map((labour) => ({
          employeeId: labour.employee_id,
          estimatedHours: labour.estimated_hours?.toString() ?? null,
        }));
        const allocations = allocateActualHours(job.actual_hours?.toString() ?? null, labourRows);
        for (const allocation of allocations) {
          if (query.technicianId && allocation.employeeId !== query.technicianId) continue;
          const labour = job.labours.find((item) => item.employee_id === allocation.employeeId);
          const technician = employees.get(allocation.employeeId) ?? {
            technicianId: allocation.employeeId,
            technicianName: labour?.employee?.full_name ?? `KTV #${allocation.employeeId}`,
            completedJobs: new Set<number>(),
            actualHours: 0,
            jobsWithHours: new Set<number>(),
            equalSplitJobs: new Set<number>(),
          };
          technician.completedJobs.add(job.id);
          if (job.actual_hours !== null) {
            technician.jobsWithHours.add(job.id);
            technician.actualHours += allocation.actualHours;
          }
          if (allocation.allocationMethod === 'equal_split') technician.equalSplitJobs.add(job.id);
          employees.set(allocation.employeeId, technician);
        }
      }
      const technicianRows = Array.from(employees.values()).map((row) => ({
        technicianId: row.technicianId,
        technicianName: row.technicianName,
        completedJobs: row.completedJobs.size,
        actualHours: Number(row.actualHours.toFixed(2)),
        actualHoursCoverageCount: row.jobsWithHours.size,
        equalSplitFallbackCount: row.equalSplitJobs.size,
      }));
      const direction = query.sortDir === 'asc' ? 1 : -1;
      technicianRows.sort((left, right) => {
        if (query.sortBy === 'technicianName') return direction * left.technicianName.localeCompare(right.technicianName);
        if (query.sortBy === 'actualHours') return direction * (left.actualHours - right.actualHours);
        return direction * (left.completedJobs - right.completedJobs);
      });
      const technicianPage = paginate(technicianRows, query.page, limit);
      const advisorIds = Array.from(new Set([...advisorRows.map((row) => row.advisor_id), ...activeAdvisorRows.map((row) => row.advisor_id)]));
      const advisorUsers = advisorIds.length
        ? await prisma.user.findMany({ where: { id: { in: advisorIds } }, select: { id: true, full_name: true } })
        : [];
      const advisorName = new Map(advisorUsers.map((user) => [user.id, user.full_name]));
      const completedMap = new Map(advisorRows.map((row) => [row.advisor_id, row._count._all]));
      const activeMap = new Map(activeAdvisorRows.map((row) => [row.advisor_id, row._count._all]));
      const advisors = advisorIds.map((advisorId) => ({
        advisorId,
        advisorName: advisorName.get(advisorId) ?? `Cố vấn #${advisorId}`,
        completedWorkOrders: completedMap.get(advisorId) ?? 0,
        activeWorkOrders: activeMap.get(advisorId) ?? 0,
      })).sort((left, right) => {
        if (query.sortBy === 'advisorName') return direction * left.advisorName.localeCompare(right.advisorName);
        if (query.sortBy === 'workOrderCount') return direction * (left.activeWorkOrders - right.activeWorkOrders);
        return direction * (left.completedWorkOrders - right.completedWorkOrders);
      });
      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        technicians: technicianPage.rows,
        technicianMeta: technicianPage.meta,
        advisors,
        jobCoverage: {
          completedJobCount: jobs.length,
          unassignedCompletedJobs: jobs.filter((job) => job.labours.length === 0).length,
          jobsWithActualHours: new Set(jobs.filter((job) => job.actual_hours !== null).map((job) => job.id)).size,
        },
      };
    };
    return options?.exportLimit
      ? loadReport()
      : withReportCache('workforce', query, reportCacheTtl('workforce', period.isClosedHistorical), loadReport);
  }
}

export const operationsReportService = new OperationsReportService();

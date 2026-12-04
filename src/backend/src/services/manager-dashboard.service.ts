import { InvoiceStatus, JobStatus, WorkOrderStatus } from '@prisma/client';
import prisma from '../utils/prisma';
import { getCache, setCache } from '../utils/redis.util';
import type { DashboardPeriodKey, DashboardResponseData } from './multi-dashboard.service';

const CACHE_TTL_SECONDS = 20;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const ACTIVE_WIP_STATUSES: WorkOrderStatus[] = [
  WorkOrderStatus.DRAFT,
  WorkOrderStatus.IN_PLANNING,
  WorkOrderStatus.PENDING_APPROVAL,
  WorkOrderStatus.APPROVED,
  WorkOrderStatus.IN_PROGRESS,
  WorkOrderStatus.BILLING_REQUESTED,
  WorkOrderStatus.FINANCIAL_CLEARED,
];
const ACTIVE_WORK_STATUSES = ACTIVE_WIP_STATUSES.filter((status) => status !== WorkOrderStatus.DRAFT);
const COMPLETED_STATUSES = [WorkOrderStatus.RELEASED, WorkOrderStatus.CLOSED];
const OPEN_JOB_STATUSES = [JobStatus.PLANNED, JobStatus.IN_PROGRESS, JobStatus.REWORK];

type PeriodDates = { startDate: Date; endDate: Date; prevStartDate: Date; prevEndDate: Date };
type AlertItem = {
  id: string;
  type: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING';
  title: string;
  subtitle: string;
  entityType: 'WORK_ORDER' | 'JOB' | 'INVENTORY' | 'STOCK_ADJUSTMENT' | 'INVOICE';
  entityId: number;
  targetRoute?: string;
  ageHours?: number;
};

function vnDateParts(date: Date) {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() };
}

function vnDayStart(date: Date) {
  const { year, month, day } = vnDateParts(date);
  return new Date(Date.UTC(year, month, day) - VN_OFFSET_MS);
}

function parseDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(value);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) - VN_OFFSET_MS);
}

function resolvePeriodDates(periodKey: DashboardPeriodKey, start?: string, end?: string): PeriodDates {
  const now = new Date();
  const todayStart = vnDayStart(now);
  let startDate: Date;
  let endDate = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1);

  switch (periodKey) {
    case 'today':
      startDate = todayStart;
      break;
    case '30days':
      startDate = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);
      break;
    case 'this_month': {
      const { year, month } = vnDateParts(now);
      startDate = new Date(Date.UTC(year, month, 1) - VN_OFFSET_MS);
      break;
    }
    case 'custom':
      startDate = start ? parseDateOnly(start) : todayStart;
      endDate = end ? new Date(parseDateOnly(end).getTime() + 24 * 60 * 60 * 1000 - 1) : endDate;
      break;
    case '7days':
    default:
      startDate = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
      break;
  }

  const duration = Math.max(1, endDate.getTime() - startDate.getTime() + 1);
  const prevEndDate = new Date(startDate.getTime() - 1);
  const prevStartDate = new Date(prevEndDate.getTime() - duration + 1);
  return { startDate, endDate, prevStartDate, prevEndDate };
}

function businessDateKey(date: Date) {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

function buildTrend(invoices: Array<{ paid_at: Date | null; issued_at: Date | null; total_amount: unknown }>, startDate: Date, endDate: Date) {
  const values = new Map<string, { value: number; count: number }>();
  for (const invoice of invoices) {
    const date = invoice.paid_at || invoice.issued_at;
    if (!date) continue;
    const key = businessDateKey(date);
    const current = values.get(key) || { value: 0, count: 0 };
    current.value += Number(invoice.total_amount || 0);
    current.count += 1;
    values.set(key, current);
  }

  const points: Array<{ date: string; label: string; value: number; count: number }> = [];
  for (let cursor = vnDayStart(startDate); cursor <= endDate; cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000)) {
    const date = businessDateKey(cursor);
    const current = values.get(date) || { value: 0, count: 0 };
    points.push({ date, label: date.slice(5), ...current });
  }
  return points;
}

function groupCount<T extends { _count: { id?: number; _all?: number } }>(rows: T[]) {
  return rows.reduce((total, row) => total + Number(row._count.id ?? row._count._all ?? 0), 0);
}

class ManagerDashboardService {
  private async withCache<T>(key: string, load: () => Promise<T>): Promise<T> {
    if (process.env.NODE_ENV !== 'test') {
      try {
        const cached = await getCache(key);
        if (cached) return JSON.parse(cached) as T;
      } catch {
        // Cache failure must not prevent dashboard data from loading.
      }
    }
    const value = await load();
    if (process.env.NODE_ENV !== 'test') await setCache(key, JSON.stringify(value), CACHE_TTL_SECONDS).catch(() => {});
    return value;
  }

  async getManagerDashboard(
    periodKey: DashboardPeriodKey = '7days',
    start?: string,
    end?: string,
    includeCompleted = false
  ): Promise<DashboardResponseData> {
    const cacheKey = `multi_dash:manager:${periodKey}:${start || ''}:${end || ''}:${includeCompleted ? 'all' : 'active'}`;
    return this.withCache(cacheKey, async () => {
      const { startDate, endDate, prevStartDate, prevEndDate } = resolvePeriodDates(periodKey, start, end);
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const periodWhere = { gte: startDate, lte: endDate };

      const activeWorkOrderWhere = { status: { in: ACTIVE_WORK_STATUSES } };
      const completedPeriodWhere = {
        status: { in: COMPLETED_STATUSES },
        OR: [
          { closed_at: { gte: startDate, lte: endDate } },
          { closed_at: null, updated_at: periodWhere },
        ],
      };
      const actionableWhere = includeCompleted
        ? {
            OR: [
              { status: { in: ACTIVE_WIP_STATUSES } },
              { status: { in: COMPLETED_STATUSES }, OR: completedPeriodWhere.OR },
            ],
          }
        : { status: { in: ACTIVE_WIP_STATUSES } };

      const [
        currentRevenue,
        previousRevenue,
        paidInvoices,
        unpaidInvoices,
        quoteGroups,
        activeCount,
        activeStatusGroups,
        completedWorkOrders,
        activeJobs,
        qcGroups,
        failedQcItems,
        totalWorkOrdersInPeriod,
        warrantyWorkOrdersInPeriod,
        employees,
        completedLabours,
        advisorActiveGroups,
        advisorCompletedGroups,
        pendingAdjustments,
        pendingAdjustmentTotal,
        inventoryItems,
        actionableWorkOrders,
      ] = await Promise.all([
        prisma.invoice.aggregate({
          _sum: { total_amount: true },
          where: {
            status: InvoiceStatus.PAID,
            OR: [{ paid_at: periodWhere }, { paid_at: null, issued_at: periodWhere }],
          },
        }),
        prisma.invoice.aggregate({
          _sum: { total_amount: true },
          where: {
            status: InvoiceStatus.PAID,
            OR: [{ paid_at: { gte: prevStartDate, lte: prevEndDate } }, { paid_at: null, issued_at: { gte: prevStartDate, lte: prevEndDate } }],
          },
        }),
        prisma.invoice.findMany({
          where: {
            status: InvoiceStatus.PAID,
            OR: [{ paid_at: periodWhere }, { paid_at: null, issued_at: periodWhere }],
          },
          select: { paid_at: true, issued_at: true, total_amount: true },
          orderBy: [{ paid_at: 'asc' }, { issued_at: 'asc' }],
        }),
        prisma.invoice.findMany({
          where: { status: InvoiceStatus.ISSUED, amount_due: { gt: 0 } },
          select: {
            id: true,
            invoice_number: true,
            work_order_id: true,
            amount_due: true,
            issued_at: true,
            work_order: { select: { wo_number: true } },
          },
        }),
        prisma.quotation.groupBy({
          by: ['status'],
          where: { created_at: periodWhere, status: { in: ['APPROVED', 'REJECTED'] } },
          _count: { id: true },
        }),
        prisma.workOrder.count({ where: activeWorkOrderWhere }),
        prisma.workOrder.groupBy({
          by: ['status'],
          where: { status: { in: ACTIVE_WIP_STATUSES } },
          _count: { id: true },
        }),
        prisma.workOrder.findMany({
          where: completedPeriodWhere,
          select: { id: true, status: true, created_at: true, closed_at: true, updated_at: true },
        }),
        prisma.job.findMany({
          where: { status: { in: OPEN_JOB_STATUSES } },
          select: {
            id: true,
            name: true,
            status: true,
            started_at: true,
            estimated_hours: true,
            is_rework: true,
            wo_service: {
              select: {
                work_order: {
                  select: { id: true, wo_number: true, vehicle: { select: { license_plate: true } } },
                },
              },
            },
            labours: { select: { employee_id: true, employee: { select: { id: true, full_name: true } } } },
          },
        }),
        prisma.qcRecord.groupBy({
          by: ['overall_result'],
          where: { created_at: periodWhere },
          _count: { id: true },
        }),
        prisma.qcItem.groupBy({
          by: ['item_name'],
          where: { result: 'FAIL', qc_record: { created_at: periodWhere } },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 5,
        }),
        prisma.workOrder.count({ where: { created_at: periodWhere } }),
        prisma.workOrder.count({
          where: { created_at: periodWhere, order_type: { in: ['WARRANTY', 'MIXED'] } },
        }),
        prisma.employee.findMany({
          where: { is_active: true, position: 'TECHNICIAN' },
          select: { id: true, full_name: true },
        }),
        prisma.jobLabour.findMany({
          where: {
            employee_id: { not: null },
            job: {
              status: { in: [JobStatus.COMPLETED, JobStatus.PASSED] },
              OR: [
                { completed_at: periodWhere },
                { completed_at: null, updated_at: periodWhere },
              ],
            },
          },
          select: { employee_id: true, estimated_hours: true, job: { select: { actual_hours: true } } },
        }),
        prisma.workOrder.groupBy({
          by: ['advisor_id'],
          where: activeWorkOrderWhere,
          _count: { id: true },
        }),
        prisma.workOrder.groupBy({
          by: ['advisor_id'],
          where: { ...completedPeriodWhere },
          _count: { id: true },
        }),
        prisma.stockAdjustment.findMany({
          where: { status: 'PENDING' },
          take: 10,
          orderBy: { created_at: 'asc' },
          select: {
            id: true,
            created_at: true,
            adjustment_quantity: true,
            reason: true,
            item: { select: { sku: true, part_category: { select: { name: true } } } },
          },
        }),
        prisma.stockAdjustment.count({ where: { status: 'PENDING' } }),
        prisma.inventoryItem.findMany({
          where: { is_active: true },
          select: { id: true, sku: true, on_hand: true, reorder_level: true, part_category: { select: { name: true } } },
        }),
        prisma.workOrder.findMany({
          where: actionableWhere,
          orderBy: { updated_at: 'desc' },
          take: 100,
          include: {
            customer: { select: { full_name: true } },
            vehicle: { select: { license_plate: true, make: true, model: true } },
            advisor: { select: { id: true, full_name: true } },
            services: {
              select: {
                jobs: { select: { status: true, started_at: true, estimated_hours: true, is_rework: true } },
              },
            },
          },
        }),
      ]);

      const activeStatusCountMap: Record<string, number> = {};
      for (const row of activeStatusGroups) activeStatusCountMap[row.status] = row._count.id;
      const distribution = ACTIVE_WORK_STATUSES
        .map((status) => ({ category: status, count: activeStatusCountMap[status] || 0 }))
        .filter((item) => item.count > 0);

      const trend = buildTrend(paidInvoices, startDate, endDate);
      const paidRevenue = Number(currentRevenue._sum.total_amount || 0);
      const previousPaidRevenue = Number(previousRevenue._sum.total_amount || 0);
      const unpaidAmountDue = unpaidInvoices.reduce((sum, invoice) => sum + Number(invoice.amount_due || 0), 0);
      const overdueInvoices = unpaidInvoices.filter(
        (invoice) => Number(invoice.amount_due || 0) > 0 && invoice.issued_at && invoice.issued_at < twentyFourHoursAgo
      );
      const approvedQuotes = quoteGroups.find((row) => row.status === 'APPROVED')?._count.id || 0;
      const rejectedQuotes = quoteGroups.find((row) => row.status === 'REJECTED')?._count.id || 0;
      const decidedQuotes = approvedQuotes + rejectedQuotes;
      const quoteApprovalRate = decidedQuotes ? Number(((approvedQuotes / decidedQuotes) * 100).toFixed(1)) : null;

      const qcPass = qcGroups.find((row) => row.overall_result === 'PASS')?._count.id || 0;
      const qcFail = qcGroups.find((row) => row.overall_result === 'FAIL')?._count.id || 0;
      const qcTotal = qcPass + qcFail;
      const qcPassRate = qcTotal ? Number(((qcPass / qcTotal) * 100).toFixed(1)) : null;
      const activeJobsWithMetrics = activeJobs.map((job) => {
        const hours = Number(job.estimated_hours || 0) > 0 ? Number(job.estimated_hours) : 8;
        const elapsedHours = job.started_at ? (now.getTime() - job.started_at.getTime()) / 3_600_000 : 0;
        const overdueHours = job.started_at && elapsedHours > hours ? Number((elapsedHours - hours).toFixed(1)) : 0;
        return { ...job, overdueHours };
      });
      const overdueJobs = activeJobsWithMetrics.filter((job) => job.overdueHours > 0);
      const reworkJobs = activeJobsWithMetrics.filter((job) => job.status === JobStatus.REWORK || job.is_rework);
      const unassignedJobsCount = activeJobsWithMetrics.filter(
        (job) => !job.labours.length || job.labours.every((labour) => !labour.employee_id)
      ).length;
      const lowStockItems = inventoryItems.filter((item) => item.on_hand <= item.reorder_level);
      const outOfStockItems = lowStockItems.filter((item) => item.on_hand === 0);

      const completedWorkOrderCount = completedWorkOrders.length;
      const cycleTimes = completedWorkOrders
        .map((order) => {
          const finishedAt = order.closed_at || order.updated_at;
          return Math.max(0, (finishedAt.getTime() - order.created_at.getTime()) / 3_600_000);
        })
        .filter(Number.isFinite);
      const avgCycleTimeHours = cycleTimes.length
        ? Number((cycleTimes.reduce((sum, value) => sum + value, 0) / cycleTimes.length).toFixed(1))
        : null;

      const stagePipeline = [
        { status: WorkOrderStatus.DRAFT, count: activeStatusCountMap[WorkOrderStatus.DRAFT] || 0 },
        { status: WorkOrderStatus.IN_PLANNING, count: activeStatusCountMap[WorkOrderStatus.IN_PLANNING] || 0 },
        { status: WorkOrderStatus.PENDING_APPROVAL, count: activeStatusCountMap[WorkOrderStatus.PENDING_APPROVAL] || 0 },
        { status: WorkOrderStatus.APPROVED, count: activeStatusCountMap[WorkOrderStatus.APPROVED] || 0 },
        { status: WorkOrderStatus.IN_PROGRESS, count: activeStatusCountMap[WorkOrderStatus.IN_PROGRESS] || 0 },
        { status: WorkOrderStatus.BILLING_REQUESTED, count: activeStatusCountMap[WorkOrderStatus.BILLING_REQUESTED] || 0 },
        { status: WorkOrderStatus.FINANCIAL_CLEARED, count: activeStatusCountMap[WorkOrderStatus.FINANCIAL_CLEARED] || 0 },
        { status: WorkOrderStatus.CLOSED, count: completedWorkOrderCount },
      ];

      const technicianMap = new Map<number, { employeeId: number; fullName: string; activeJobs: number; completedInPeriod: number; estimatedHours: number; actualHours: number }>();
      for (const employee of employees) {
        technicianMap.set(employee.id, {
          employeeId: employee.id,
          fullName: employee.full_name,
          activeJobs: 0,
          completedInPeriod: 0,
          estimatedHours: 0,
          actualHours: 0,
        });
      }
      for (const job of activeJobsWithMetrics) {
        for (const labour of job.labours) {
          if (!labour.employee_id) continue;
          const technician = technicianMap.get(labour.employee_id);
          if (technician) technician.activeJobs += 1;
        }
      }
      for (const labour of completedLabours) {
        if (!labour.employee_id) continue;
        const technician = technicianMap.get(labour.employee_id);
        if (!technician) continue;
        technician.completedInPeriod += 1;
        technician.estimatedHours += Number(labour.estimated_hours || 0);
        technician.actualHours += Number(labour.job.actual_hours || 0);
      }
      const technicians = [...technicianMap.values()]
        .sort((a, b) => b.activeJobs - a.activeJobs || b.completedInPeriod - a.completedInPeriod)
        .slice(0, 6)
        .map((tech) => ({
          ...tech,
          labourEfficiency: tech.actualHours > 0 ? Number(((tech.estimatedHours / tech.actualHours) * 100).toFixed(1)) : null,
        }));

      const activeAdvisors = new Map<number, number>();
      for (const row of advisorActiveGroups) {
        if (typeof row.advisor_id === 'number') activeAdvisors.set(row.advisor_id, row._count.id);
      }
      const completedAdvisors = new Map<number, number>();
      for (const row of advisorCompletedGroups) {
        if (typeof row.advisor_id === 'number') completedAdvisors.set(row.advisor_id, row._count.id);
      }
      const advisorIds = [...new Set([...activeAdvisors.keys(), ...completedAdvisors.keys()])];
      const advisorUsers = advisorIds.length
        ? await prisma.user.findMany({ where: { id: { in: advisorIds } }, select: { id: true, full_name: true } })
        : [];
      const advisorNames = new Map(advisorUsers.map((user) => [user.id, user.full_name]));
      const advisors = advisorIds
        .map((userId) => ({
          userId,
          fullName: advisorNames.get(userId) || `SA #${userId}`,
          activeWos: activeAdvisors.get(userId) || 0,
          completedInPeriod: completedAdvisors.get(userId) || 0,
        }))
        .sort((a, b) => b.activeWos - a.activeWos)
        .slice(0, 6);

      const pendingAdjustmentCount = Number(pendingAdjustmentTotal) || 0;
      const warrantyRate = totalWorkOrdersInPeriod
        ? Number(((warrantyWorkOrdersInPeriod / totalWorkOrdersInPeriod) * 100).toFixed(1))
        : null;
      const actionableList = actionableWorkOrders.map((order) => {
        const jobs = (order.services || []).flatMap((service) => service.jobs || []);
        const orderOverdueJobs = jobs.filter((job) => {
          if (!job.started_at || !OPEN_JOB_STATUSES.some((status) => status === job.status)) return false;
          const slaHours = Number(job.estimated_hours || 0) > 0 ? Number(job.estimated_hours) : 8;
          return (now.getTime() - job.started_at.getTime()) / 3_600_000 > slaHours;
        }).length;
        const orderReworkJobs = jobs.filter((job) => job.status === JobStatus.REWORK || job.is_rework).length;
        return {
          id: order.id,
          woNumber: order.wo_number,
          customerName: order.customer?.full_name ?? '',
          vehiclePlate: order.vehicle?.license_plate ?? '',
          advisorName: order.advisor?.full_name ?? '',
          status: order.status,
          orderType: order.order_type,
          updatedAt: order.updated_at,
          stageAgeHours: Number(((now.getTime() - order.updated_at.getTime()) / 3_600_000).toFixed(1)),
          overdueJobsCount: orderOverdueJobs,
          reworkJobsCount: orderReworkJobs,
        };
      });

      const alerts: AlertItem[] = [];
      for (const job of overdueJobs.slice(0, 10)) {
        const wo = job.wo_service.work_order;
        alerts.push({
          id: `overdue-job-${job.id}`,
          type: 'OVERDUE_JOB',
          severity: 'CRITICAL',
          title: `Quá hạn SLA: ${job.name}`,
          subtitle: `${wo.wo_number} • ${wo.vehicle.license_plate} • trễ ${job.overdueHours} giờ`,
          entityType: 'WORK_ORDER',
          entityId: wo.id,
          ageHours: job.overdueHours,
        });
      }
      for (const job of reworkJobs.slice(0, 5)) {
        const wo = job.wo_service.work_order;
        alerts.push({
          id: `rework-job-${job.id}`,
          type: 'REWORK_JOB',
          severity: 'HIGH',
          title: `Cần làm lại: ${job.name}`,
          subtitle: `${wo.wo_number} • ${wo.vehicle.license_plate}`,
          entityType: 'WORK_ORDER',
          entityId: wo.id,
        });
      }
      for (const adjustment of pendingAdjustments.slice(0, 5)) {
        alerts.push({
          id: `stock-adjustment-${adjustment.id}`,
          type: 'PENDING_STOCK_ADJUSTMENT',
          severity: 'HIGH',
          title: `Phiếu điều chỉnh chờ duyệt: ${adjustment.item.sku}`,
          subtitle: `${adjustment.item.part_category.name} • ${adjustment.reason}`,
          entityType: 'STOCK_ADJUSTMENT',
          entityId: adjustment.id,
          targetRoute: '/inventory',
        });
      }
      if (outOfStockItems.length) {
        alerts.push({
          id: 'out-of-stock-summary',
          type: 'OUT_OF_STOCK',
          severity: 'WARNING',
          title: `${outOfStockItems.length} mã phụ tùng đã hết hàng`,
          subtitle: 'Kiểm tra tồn kho và kế hoạch bổ sung vật tư.',
          entityType: 'INVENTORY',
          entityId: outOfStockItems[0].id,
          targetRoute: '/inventory',
        });
      }
      if (lowStockItems.length && !outOfStockItems.length) {
        alerts.push({
          id: 'low-stock-summary',
          type: 'LOW_STOCK',
          severity: 'WARNING',
          title: `${lowStockItems.length} mã phụ tùng dưới mức tồn tối thiểu`,
          subtitle: 'Rà soát khả năng ảnh hưởng đến tiến độ sửa chữa.',
          entityType: 'INVENTORY',
          entityId: lowStockItems[0].id,
          targetRoute: '/inventory',
        });
      }
      for (const invoice of overdueInvoices.slice(0, 5)) {
        alerts.push({
          id: `overdue-invoice-${invoice.id}`,
          type: 'OVERDUE_INVOICE',
          severity: 'WARNING',
          title: `Hóa đơn chờ thu: ${invoice.invoice_number ?? ''}`,
          subtitle: `${invoice.work_order?.wo_number ?? 'N/A'} • còn nợ ${Number(invoice.amount_due || 0).toLocaleString('vi-VN')} ₫`,
          entityType: 'INVOICE',
          entityId: invoice.id,
          targetRoute: '/reports',
          ageHours: invoice.issued_at ? Number(((now.getTime() - invoice.issued_at.getTime()) / 3_600_000).toFixed(1)) : undefined,
        });
      }
      const severityOrder = { CRITICAL: 0, HIGH: 1, WARNING: 2 };
      alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

      const totalActiveJobs = activeJobsWithMetrics.length;
      const inExecutionCount = [WorkOrderStatus.IN_PLANNING, WorkOrderStatus.APPROVED, WorkOrderStatus.IN_PROGRESS]
        .reduce((sum, status) => sum + (activeStatusCountMap[status] || 0), 0);
      const waitingCount = [WorkOrderStatus.PENDING_APPROVAL, WorkOrderStatus.BILLING_REQUESTED, WorkOrderStatus.FINANCIAL_CLEARED]
        .reduce((sum, status) => sum + (activeStatusCountMap[status] || 0), 0);
      const criticalAlertCount = overdueJobs.length + pendingAdjustmentCount + outOfStockItems.length;

      const qcPassRateValue = qcPassRate === null ? '—' : qcPassRate;
      return {
        portal: 'manager',
        period: { key: periodKey, startDate: startDate.toISOString(), endDate: endDate.toISOString() },
        kpis: [
          {
            key: 'totalRevenue',
            label: 'Doanh thu thực thu',
            value: paidRevenue,
            prevValue: previousPaidRevenue,
            format: 'currency',
            meta: { unpaidAmountDue, unpaidInvoicesCount: unpaidInvoices.length },
          },
          {
            key: 'activeWorkOrders',
            label: 'Lệnh xe đang mở',
            value: activeCount,
            format: 'number',
            unit: 'lệnh',
            meta: {
              inExecutionCount,
              waitingCount,
              inExecutionPct: activeCount ? Number(((inExecutionCount / activeCount) * 100).toFixed(1)) : 0,
              activeJobs: totalActiveJobs,
            },
          },
          {
            key: 'qcPassRate',
            label: 'Tỷ lệ đạt QC',
            value: qcPassRateValue,
            format: 'percent',
            meta: { qcPass, qcFail, qcTotal, reworkJobsCount: reworkJobs.length },
          },
          {
            key: 'criticalAlerts',
            label: 'Cảnh báo cần xử lý',
            value: criticalAlertCount,
            format: 'number',
            trendInverted: true,
            unit: 'mục',
            meta: {
              overdueJobsCount: overdueJobs.length,
              pendingAdjustmentsCount: pendingAdjustmentCount,
              outOfStockItemsCount: outOfStockItems.length,
              lowStockItemsCount: lowStockItems.length,
            },
          },
        ],
        charts: { trend, distribution, stagePipeline },
        financialSummary: {
          averageOrderValue: paidInvoices.length ? paidRevenue / paidInvoices.length : null,
          unpaidInvoicesCount: unpaidInvoices.length,
          unpaidAmountDue,
          quoteApprovalRate,
          approvedQuotesCount: approvedQuotes,
          rejectedQuotesCount: rejectedQuotes,
        },
        alerts: {
          summary: {
            overdueJobs: overdueJobs.length,
            reworkJobs: reworkJobs.length,
            pendingStockAdjustments: pendingAdjustmentCount,
            lowStockItems: lowStockItems.length,
            outOfStockItems: outOfStockItems.length,
            overdueInvoices: overdueInvoices.length,
            total: alerts.length,
          },
          items: alerts.slice(0, 15),
        },
        workforce: { technicians, advisors, unassignedJobsCount },
        quality: {
          qcTotal,
          qcPass,
          qcFail,
          qcPassRate,
          reworkJobsCount: reworkJobs.length,
          warrantyWoCount: warrantyWorkOrdersInPeriod,
          totalWoInPeriod: totalWorkOrdersInPeriod,
          warrantyRate,
          topFailedQcItems: failedQcItems.map((item) => ({ itemName: item.item_name, failCount: item._count.id })),
        },
        operationalMetrics: { avgCycleTimeHours, completedInPeriodCount: completedWorkOrderCount },
        actionableList,
      };
    });
  }
}

export const managerDashboardService = new ManagerDashboardService();

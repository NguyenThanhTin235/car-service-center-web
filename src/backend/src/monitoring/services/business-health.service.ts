import prisma from '../../utils/prisma';
import { getAiMetricsSnapshot } from '../../utils/ai-telemetry.util';

export interface BusinessAnomalyGroup {
  key: string;
  title: string;
  severity: 'OK' | 'WARNING' | 'CRITICAL';
  metrics: Array<{
    label: string;
    count: number;
    threshold: number;
    description: string;
  }>;
  actionHref: string;
  actionLabel: string;
}

export async function getBusinessHealthSnapshot() {
  const now = new Date();
  const h2Ago = new Date(now.getTime() - 2 * 3600 * 1000);
  const h4Ago = new Date(now.getTime() - 4 * 3600 * 1000);
  const h24Ago = new Date(now.getTime() - 24 * 3600 * 1000);
  const h48Ago = new Date(now.getTime() - 48 * 3600 * 1000);
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const [
    overdueAppointments,
    stuckIntakes,
    stuckDraftOrPlanningWos,
    stuckPendingApprovalWos,
    clearedNotReleasedWos,
    unassignedJobs,
    reworkJobs,
    stuckDraftInvoices,
    invoiceWoMismatch,
    expiredPendingPayments,
    failedPayments24h,
    qcFailed24h,
    awaitingQcServices,
  ] = await Promise.all([
    prisma.appointment.count({
      where: {
        status: { in: ['REQUESTED', 'CONFIRMED'] },
        scheduled_date: { lt: todayStart },
      },
    }),
    prisma.intakeRecord.count({
      where: {
        status: 'QUEUED',
        arrived_at: { lt: h4Ago },
      },
    }),
    prisma.workOrder.count({
      where: {
        status: { in: ['DRAFT', 'IN_PLANNING'] },
        updated_at: { lt: h24Ago },
      },
    }),
    prisma.workOrder.count({
      where: {
        status: 'PENDING_APPROVAL',
        updated_at: { lt: h48Ago },
      },
    }),
    prisma.workOrder.count({
      where: {
        status: 'FINANCIAL_CLEARED',
        updated_at: { lt: h48Ago },
      },
    }),
    prisma.job.count({
      where: {
        status: 'PLANNED',
        labours: { none: {} },
        wo_service: {
          work_order: {
            status: { in: ['APPROVED', 'IN_PROGRESS'] },
          },
        },
      },
    }),
    prisma.job.count({
      where: { status: 'REWORK' },
    }),
    prisma.invoice.count({
      where: {
        status: 'DRAFT',
        created_at: { lt: h24Ago },
      },
    }),
    prisma.invoice.count({
      where: {
        status: 'PAID',
        work_order: {
          status: 'BILLING_REQUESTED',
        },
      },
    }),
    prisma.payment.count({
      where: {
        status: 'PENDING',
        expires_at: { lt: h2Ago },
      },
    }),
    prisma.payment.count({
      where: {
        status: 'FAILED',
        created_at: { gte: h24Ago },
      },
    }),
    prisma.qcRecord.count({
      where: {
        overall_result: 'FAIL',
        created_at: { gte: h24Ago },
      },
    }),
    prisma.woService.count({
      where: {
        status: 'COMPLETED',
        qc_records: { none: {} },
        work_order: {
          status: { in: ['IN_PROGRESS', 'BILLING_REQUESTED'] },
        },
      },
    }),
  ]);

  const aiSnap = getAiMetricsSnapshot();
  const aiWorkflows = Object.values(aiSnap.workflows) as Array<{
    errorCount?: number;
    timeoutCount?: number;
    fallbackCount?: number;
  }>;
  const aiErrors = aiWorkflows.reduce((s, w) => s + (w.errorCount || 0), 0);
  const aiTimeouts = aiWorkflows.reduce((s, w) => s + (w.timeoutCount || 0), 0);
  const aiFallbacks = aiWorkflows.reduce((s, w) => s + (w.fallbackCount || 0), 0);

  const groups: BusinessAnomalyGroup[] = [
    {
      key: 'APPOINTMENT_INTAKE',
      title: 'Lịch hẹn & Tiếp nhận xe',
      severity: stuckIntakes > 0 || overdueAppointments > 5 ? 'WARNING' : 'OK',
      metrics: [
        {
          label: 'Lịch hẹn quá ngày chưa xử lý',
          count: overdueAppointments,
          threshold: 5,
          description: 'Lịch hẹn REQUESTED/CONFIRMED đã qua ngày hẹn',
        },
        {
          label: 'Phiếu tiếp nhận kẹt > 4 giờ',
          count: stuckIntakes,
          threshold: 0,
          description: 'IntakeRecord ở trạng thái QUEUED quá 4h chưa lập WO',
        },
      ],
      actionHref: '/staff/appointments',
      actionLabel: 'Xem lịch hẹn',
    },
    {
      key: 'WORK_ORDER',
      title: 'Lệnh sửa chữa (Work Order)',
      severity:
        clearedNotReleasedWos > 0 || stuckDraftOrPlanningWos > 3 || stuckPendingApprovalWos > 5
          ? 'WARNING'
          : 'OK',
      metrics: [
        {
          label: 'WO kẹt Nháp / Lập kế hoạch > 24h',
          count: stuckDraftOrPlanningWos,
          threshold: 3,
          description: 'Không có cập nhật mới trong 24 giờ',
        },
        {
          label: 'WO chờ khách duyệt > 48h',
          count: stuckPendingApprovalWos,
          threshold: 5,
          description: 'Đang ở PENDING_APPROVAL quá 48 giờ',
        },
        {
          label: 'Đã quyết toán > 48h chưa xuất xưởng',
          count: clearedNotReleasedWos,
          threshold: 0,
          description: 'Đã FINANCIAL_CLEARED nhưng chưa bàn giao xe',
        },
      ],
      actionHref: '/advisor/work-orders',
      actionLabel: 'Xem lệnh sửa chữa',
    },
    {
      key: 'SERVICE_JOB',
      title: 'Công việc kỹ thuật (Jobs)',
      severity: unassignedJobs > 0 || reworkJobs > 2 ? 'WARNING' : 'OK',
      metrics: [
        {
          label: 'Job chưa phân công KTV',
          count: unassignedJobs,
          threshold: 0,
          description: 'Job PLANNED thuộc WO đã duyệt nhưng chưa gán nhân công',
        },
        {
          label: 'Job đang phải làm lại (REWORK)',
          count: reworkJobs,
          threshold: 2,
          description: 'Phát sinh từ kiểm định QC không đạt',
        },
      ],
      actionHref: '/manager/kanban',
      actionLabel: 'Xem bảng điều phối',
    },
    {
      key: 'QUOTATION_INVOICE',
      title: 'Báo giá & Hóa đơn',
      severity: invoiceWoMismatch > 0 ? 'CRITICAL' : stuckDraftInvoices > 0 ? 'WARNING' : 'OK',
      metrics: [
        {
          label: 'Lệch đồng bộ Invoice PAID / WO chưa clear',
          count: invoiceWoMismatch,
          threshold: 0,
          description: 'Hóa đơn đã PAID nhưng WO vẫn ở BILLING_REQUESTED',
        },
        {
          label: 'Hóa đơn Nháp (DRAFT) > 24h',
          count: stuckDraftInvoices,
          threshold: 0,
          description: 'Hóa đơn nháp chưa được phát hành quá 24 giờ',
        },
      ],
      actionHref: '/staff/billing',
      actionLabel: 'Kiểm tra thu ngân',
    },
    {
      key: 'PAYMENT',
      title: 'Thanh toán & SePay',
      severity: failedPayments24h > 3 || expiredPendingPayments > 5 ? 'WARNING' : 'OK',
      metrics: [
        {
          label: 'Giao dịch PENDING quá hạn QR',
          count: expiredPendingPayments,
          threshold: 5,
          description: 'QR quá hạn expires_at > 2 giờ chưa đóng',
        },
        {
          label: 'Giao dịch thanh toán FAILED (24h)',
          count: failedPayments24h,
          threshold: 3,
          description: 'Lỗi thanh toán hoặc callback thất bại trong 24h',
        },
      ],
      actionHref: '/audit-logs?module=BILLING_PAYMENT&status=FAILURE',
      actionLabel: 'Xem log thanh toán',
    },
    {
      key: 'QC_RELEASE',
      title: 'Kiểm định QC & Xuất xưởng',
      severity: qcFailed24h > 3 || awaitingQcServices > 5 ? 'WARNING' : 'OK',
      metrics: [
        {
          label: 'Dịch vụ hoàn thành chờ QC',
          count: awaitingQcServices,
          threshold: 5,
          description: 'WoService COMPLETED chưa có bản ghi QC',
        },
        {
          label: 'Lượt QC không đạt (FAIL - 24h)',
          count: qcFailed24h,
          threshold: 3,
          description: 'Số lần kiểm định không đạt trong 24 giờ qua',
        },
      ],
      actionHref: '/manager/kanban',
      actionLabel: 'Xem tiến độ QC',
    },
    {
      key: 'AI_PLANNER',
      title: 'Phân công & Gợi ý AI',
      severity: aiErrors > 3 || aiTimeouts > 0 ? 'WARNING' : 'OK',
      metrics: [
        {
          label: 'Lỗi AI (từ lúc khởi động)',
          count: aiErrors,
          threshold: 3,
          description: 'Tổng số lượt gọi AI gặp lỗi',
        },
        {
          label: 'AI Timeout / Fallback',
          count: aiTimeouts + aiFallbacks,
          threshold: 2,
          description: 'Lượt phải chuyển model dự phòng hoặc quá thời gian',
        },
      ],
      actionHref: '/monitoring/integrations',
      actionLabel: 'Xem chi tiết AI',
    },
  ];

  const criticalCount = groups.filter((g) => g.severity === 'CRITICAL').length;
  const warningCount = groups.filter((g) => g.severity === 'WARNING').length;

  return {
    overallStatus: criticalCount > 0 ? 'CRITICAL' : warningCount > 0 ? 'WARNING' : 'OK',
    criticalCount,
    warningCount,
    groups,
  };
}

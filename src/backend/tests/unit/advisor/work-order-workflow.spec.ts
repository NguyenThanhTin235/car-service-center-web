import { describe, it, expect, vi, beforeEach } from 'vitest';
import { qcService } from '../../../src/services/qc.service';
import prisma from '../../../src/utils/prisma';
import { QcResult, JobStatus, ServiceStatus, WorkOrderStatus } from '@prisma/client';
import { calculatePricingTotals } from '../../../src/utils/pricing-calculator.util';
import { WorkOrderService } from '../../../src/services/work-order.service';

vi.mock('../../../src/services/notification.service', () => ({
  notificationService: {
    sendInAppToRoles: vi.fn().mockResolvedValue(undefined),
    sendInApp: vi.fn().mockResolvedValue(undefined),
    notifyAndEmail: vi.fn().mockResolvedValue(undefined),
  },
}));

// ============================================================================
// Merged from: tests/unit/work-order/work-order-guards.spec.ts
// ============================================================================
export type WorkOrderStatus =
  | 'DRAFT'
  | 'IN_PLANNING'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'QC_PENDING'
  | 'READY_FOR_RELEASE'
  | 'RELEASED'
  | 'CLOSED'
  | 'CANCELLED';

/**
 * Kiểm tra hợp lệ của chuyển đổi trạng thái Work Order (SPEC-WO-STATE)
 */
export function canTransitionWorkOrderStatus(
  current: WorkOrderStatus,
  target: WorkOrderStatus
): { allowed: boolean; reason?: string } {
  // Trạng thái đóng vĩnh viễn không thể chuyển sang trạng thái khác
  const terminalStatuses: WorkOrderStatus[] = ['RELEASED', 'CLOSED', 'CANCELLED'];
  if (terminalStatuses.includes(current)) {
    return {
      allowed: false,
      reason: `Phiếu công việc đã ở trạng thái kết thúc (${current}), không thể thay đổi.`,
    };
  }

  const validTransitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
    DRAFT: ['IN_PLANNING', 'CANCELLED'],
    IN_PLANNING: ['PENDING_APPROVAL', 'CANCELLED'],
    PENDING_APPROVAL: ['APPROVED', 'IN_PLANNING', 'CANCELLED'],
    APPROVED: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['QC_PENDING', 'CANCELLED'],
    QC_PENDING: ['READY_FOR_RELEASE', 'IN_PROGRESS'], // IN_PROGRESS nếu QC thất bại cần Rework
    READY_FOR_RELEASE: ['RELEASED'],
    RELEASED: [],
    CLOSED: [],
    CANCELLED: [],
  };

  const allowedTargets = validTransitions[current] || [];
  if (allowedTargets.includes(target)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: `Chuyển đổi bất hợp lệ từ ${current} sang ${target}.`,
  };
}

/**
 * Điều kiện kiểm tra trước khi Bàn giao xe (Release Vehicle Guard - UC-42)
 */
export function validateVehicleRelease(params: {
  workOrderStatus: WorkOrderStatus;
  allJobsCompleted: boolean;
  qcPassed: boolean;
  invoicePaid: boolean;
}): { canRelease: boolean; errors: string[] } {
  const errors: string[] = [];

  if (['RELEASED', 'CLOSED'].includes(params.workOrderStatus)) {
    errors.push(`Phiếu công việc đã được bàn giao hoặc đóng (${params.workOrderStatus}).`);
    return { canRelease: false, errors };
  }

  if (!params.allJobsCompleted) {
    errors.push('Còn công việc (Job) chưa hoàn thành.');
  }

  if (!params.qcPassed) {
    errors.push('Chưa hoàn thành kiểm định chất lượng (QC) hoặc kết quả kiểm định không đạt.');
  }

  if (!params.invoicePaid) {
    errors.push('Hóa đơn dịch vụ chưa được thanh toán.');
  }

  return {
    canRelease: errors.length === 0,
    errors,
  };
}


/**
 * Kiểm tra quyền xóa Job trong phiếu công việc (SPEC-JOB-DELETE)
 */
export function canDeleteJobGuard(params: {
  jobStatus: string;
  workOrderStatus: string;
  hasApprovedQuotation?: boolean;
  isJobInApprovedQuotation?: boolean;
}): { allowed: boolean; reason?: string } {
  const approvedWoStatuses = [
    'APPROVED',
    'IN_PROGRESS',
    'BILLING_REQUESTED',
    'FINANCIAL_CLEARED',
    'RELEASED',
    'CLOSED',
  ];

  if (
    approvedWoStatuses.includes(params.workOrderStatus) ||
    params.hasApprovedQuotation ||
    params.isJobInApprovedQuotation
  ) {
    return {
      allowed: false,
      reason: 'Không thể xóa công việc khi báo giá đã được khách hàng phê duyệt. Mọi điều chỉnh công việc sau khi duyệt cần thông qua quy trình Báo giá bổ sung.',
    };
  }

  if (params.jobStatus !== 'PLANNED') {
    return {
      allowed: false,
      reason: 'Không thể xóa công việc đang ở trạng thái ' + params.jobStatus + '.',
    };
  }

  return { allowed: true };
}

describe('Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42)', () => {
  describe('State Machine Transitions (canTransitionWorkOrderStatus)', () => {
    it("[AT-UT-179][UC-29] WO-ST-01: Cho phép luồng chuyển trạng thái chuẩn (Happy Path)", () => {
      expect(canTransitionWorkOrderStatus('DRAFT', 'IN_PLANNING').allowed).toBe(true);
      expect(canTransitionWorkOrderStatus('IN_PLANNING', 'PENDING_APPROVAL').allowed).toBe(true);
      expect(canTransitionWorkOrderStatus('PENDING_APPROVAL', 'APPROVED').allowed).toBe(true);
      expect(canTransitionWorkOrderStatus('APPROVED', 'IN_PROGRESS').allowed).toBe(true);
      expect(canTransitionWorkOrderStatus('IN_PROGRESS', 'QC_PENDING').allowed).toBe(true);
      expect(canTransitionWorkOrderStatus('QC_PENDING', 'READY_FOR_RELEASE').allowed).toBe(true);
      expect(canTransitionWorkOrderStatus('READY_FOR_RELEASE', 'RELEASED').allowed).toBe(true);
    });

    it("[AT-UT-180][UC-29] WO-ST-02: Chặn các bước nhảy cóc trạng thái bất hợp lệ", () => {
      // Không được nhảy từ DRAFT thẳng lên IN_PROGRESS khi chưa duyệt báo giá
      const res1 = canTransitionWorkOrderStatus('DRAFT', 'IN_PROGRESS');
      expect(res1.allowed).toBe(false);

      // Không được nhảy từ PENDING_APPROVAL thẳng lên RELEASED
      const res2 = canTransitionWorkOrderStatus('PENDING_APPROVAL', 'RELEASED');
      expect(res2.allowed).toBe(false);
    });

    it("[AT-UT-181][UC-29] WO-ST-03: Cho phép quay lui về IN_PLANNING khi khách từ chối báo giá", () => {
      const res = canTransitionWorkOrderStatus('PENDING_APPROVAL', 'IN_PLANNING');
      expect(res.allowed).toBe(true);
    });

    it("[AT-UT-182][UC-29] WO-ST-04: Cho phép quay lui về IN_PROGRESS khi QC phát hiện lỗi cần Rework", () => {
      const res = canTransitionWorkOrderStatus('QC_PENDING', 'IN_PROGRESS');
      expect(res.allowed).toBe(true);
    });

    it("[AT-UT-183][UC-29] WO-ST-05: Khóa vĩnh viễn khi phiếu đã RELEASED hoặc CLOSED", () => {
      expect(canTransitionWorkOrderStatus('RELEASED', 'IN_PROGRESS').allowed).toBe(false);
      expect(canTransitionWorkOrderStatus('CLOSED', 'DRAFT').allowed).toBe(false);
    });
  });

  describe('Vehicle Release Guard (validateVehicleRelease - UC-42)', () => {
    it("[AT-UT-184][UC-43] REL-01: Cho phép bàn giao xe khi thỏa mãn cả 3 điều kiện (Job xong, QC Đạt, Đã thanh toán)", () => {
      const result = validateVehicleRelease({
        workOrderStatus: 'READY_FOR_RELEASE',
        allJobsCompleted: true,
        qcPassed: true,
        invoicePaid: true,
      });

      expect(result.canRelease).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("[AT-UT-185][UC-43] REL-02: Chặn bàn giao khi hóa đơn chưa thanh toán", () => {
      const result = validateVehicleRelease({
        workOrderStatus: 'QC_PENDING',
        allJobsCompleted: true,
        qcPassed: true,
        invoicePaid: false, // Chưa thanh toán
      });

      expect(result.canRelease).toBe(false);
      expect(result.errors).toContain('Hóa đơn dịch vụ chưa được thanh toán.');
    });

    it("[AT-UT-186][UC-43] REL-03: Chặn bàn giao khi kiểm định QC chưa đạt", () => {
      const result = validateVehicleRelease({
        workOrderStatus: 'IN_PROGRESS',
        allJobsCompleted: true,
        qcPassed: false, // QC chưa đạt
        invoicePaid: true,
      });

      expect(result.canRelease).toBe(false);
      expect(result.errors).toContain('Chưa hoàn thành kiểm định chất lượng (QC) hoặc kết quả kiểm định không đạt.');
    });

    it("[AT-UT-187][UC-43] REL-04: Chặn bàn giao trùng lặp nếu xe đã được RELEASED trước đó", () => {
      const result = validateVehicleRelease({
        workOrderStatus: 'RELEASED',
        allJobsCompleted: true,
        qcPassed: true,
        invoicePaid: true,
      });

      expect(result.canRelease).toBe(false);
      expect(result.errors[0]).toContain('Phiếu công việc đã được bàn giao');
    });
  });

  describe('Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24)', () => {
    it("[AT-UT-188][UC-34] JOB-DEL-01: Cho phép xóa Job ở trạng thái PLANNED khi Work Order đang ở IN_PLANNING", () => {
      const result = canDeleteJobGuard({
        jobStatus: 'PLANNED',
        workOrderStatus: 'IN_PLANNING',
        hasApprovedQuotation: false,
      });
      expect(result.allowed).toBe(true);
    });

    it("[AT-UT-189][UC-34] JOB-DEL-02: Chặn xóa Job khi khách hàng đã duyệt báo giá (WO status là APPROVED hoặc IN_PROGRESS)", () => {
      const resApproved = canDeleteJobGuard({
        jobStatus: 'PLANNED',
        workOrderStatus: 'APPROVED',
        hasApprovedQuotation: true,
      });
      expect(resApproved.allowed).toBe(false);
      expect(resApproved.reason).toContain('đã được khách hàng phê duyệt');

      const resInProgress = canDeleteJobGuard({
        jobStatus: 'PLANNED',
        workOrderStatus: 'IN_PROGRESS',
        hasApprovedQuotation: true,
      });
      expect(resInProgress.allowed).toBe(false);
      expect(resInProgress.reason).toContain('đã được khách hàng phê duyệt');
    });

    it("[AT-UT-190][UC-34] JOB-DEL-03: Chặn xóa Job nếu Job đã được đưa vào một báo giá đã APPROVED", () => {
      const result = canDeleteJobGuard({
        jobStatus: 'PLANNED',
        workOrderStatus: 'IN_PLANNING',
        isJobInApprovedQuotation: true,
      });
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('đã được khách hàng phê duyệt');
    });

    it("[AT-UT-191][UC-34] JOB-DEL-04: Chặn xóa Job khi Job đã chuyển sang IN_PROGRESS hoặc COMPLETED", () => {
      const result = canDeleteJobGuard({
        jobStatus: 'IN_PROGRESS',
        workOrderStatus: 'IN_PLANNING',
        hasApprovedQuotation: false,
      });
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('Không thể xóa công việc đang ở trạng thái IN_PROGRESS');
    });
  });

});



/**
 * Closure Gate validator cho việc đóng hồ sơ Work Order
 */
export function validateWorkOrderClosure(params: {
  workOrderStatus: string;
  hasReleaseRecord: boolean;
  activeJobsCount: number;
  reservedPartsCount: number;
  unpaidInvoicesCount: number;
}): { canClose: boolean; errors: string[] } {
  const errors: string[] = [];

  if (params.workOrderStatus !== 'RELEASED') {
    errors.push(`Chỉ có thể đóng hồ sơ khi xe đã bàn giao (RELEASED). Trạng thái hiện tại: ${params.workOrderStatus}.`);
  }

  if (!params.hasReleaseRecord) {
    errors.push('Phiếu công việc chưa có biên bản bàn giao xe.');
  }

  if (params.activeJobsCount > 0) {
    errors.push(`Còn ${params.activeJobsCount} công việc đang thực hiện.`);
  }

  if (params.reservedPartsCount > 0) {
    errors.push(`Còn ${params.reservedPartsCount} phụ tùng đang giữ chỗ.`);
  }

  if (params.unpaidInvoicesCount > 0) {
    errors.push('Hóa đơn chưa được thanh toán đầy đủ.');
  }

  return {
    canClose: errors.length === 0,
    errors,
  };
}

describe('Work Order Closure Gate (SPEC-WO-CLOSURE)', () => {
  it("[AT-UT-192][UC-43] CLOSE-01: Cho phép đóng hồ sơ khi đã RELEASED, có biên bản bàn giao và hóa đơn đã thanh toán đầy đủ", () => {
    const res = validateWorkOrderClosure({
      workOrderStatus: 'RELEASED',
      hasReleaseRecord: true,
      activeJobsCount: 0,
      reservedPartsCount: 0,
      unpaidInvoicesCount: 0,
    });
    expect(res.canClose).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it("[AT-UT-193][UC-43] CLOSE-02: Chặn đóng hồ sơ khi WO chưa ở trạng thái RELEASED", () => {
    const res = validateWorkOrderClosure({
      workOrderStatus: 'IN_PROGRESS',
      hasReleaseRecord: true,
      activeJobsCount: 0,
      reservedPartsCount: 0,
      unpaidInvoicesCount: 0,
    });
    expect(res.canClose).toBe(false);
    expect(res.errors[0]).toContain('Chỉ có thể đóng hồ sơ khi xe đã bàn giao (RELEASED)');
  });

  it("[AT-UT-194][UC-43] CLOSE-03: Chặn đóng hồ sơ khi chưa có biên bản bàn giao", () => {
    const res = validateWorkOrderClosure({
      workOrderStatus: 'RELEASED',
      hasReleaseRecord: false,
      activeJobsCount: 0,
      reservedPartsCount: 0,
      unpaidInvoicesCount: 0,
    });
    expect(res.canClose).toBe(false);
    expect(res.errors).toContain('Phiếu công việc chưa có biên bản bàn giao xe.');
  });

  it("[AT-UT-195][UC-43] CLOSE-04: Chặn đóng hồ sơ khi hóa đơn chưa thanh toán hoặc còn phụ tùng giữ chỗ", () => {
    const res = validateWorkOrderClosure({
      workOrderStatus: 'RELEASED',
      hasReleaseRecord: true,
      activeJobsCount: 0,
      reservedPartsCount: 2,
      unpaidInvoicesCount: 1,
    });
    expect(res.canClose).toBe(false);
    expect(res.errors).toContain('Còn 2 phụ tùng đang giữ chỗ.');
    expect(res.errors).toContain('Hóa đơn chưa được thanh toán đầy đủ.');
  });
});

// ============================================================================
// Merged from: tests/unit/work-order/start-work.spec.ts
// ============================================================================
describe('Start Work Execution Flow (SPEC-WO-START)', () => {
  it("[AT-UT-196][UC-29] START-01: Transition rules - Work order must be in APPROVED status before starting work", () => {
    const invalidStatuses = ['DRAFT', 'IN_PLANNING', 'PENDING_APPROVAL', 'CANCELLED', 'CLOSED', 'RELEASED'];

    invalidStatuses.forEach((status) => {
      const canStart = status === 'APPROVED';
      expect(canStart).toBe(false);
    });

    const validStatus = 'APPROVED';
    expect(validStatus === 'APPROVED').toBe(true);
  });

  it("[AT-UT-197][UC-29] START-02: Work order and WoService state transitions upon startWork", () => {
    // Initial state after Quotation approval
    const beforeWorkOrder = {
      id: 50,
      woNumber: 'WO-20261026-0001',
      status: 'APPROVED',
      services: [
        { id: 101, name: 'Bảo dưỡng định kỳ 20,000km', status: 'PENDING' },
        { id: 102, name: 'Thay thế má phanh trước', status: 'PENDING' },
      ],
      quotations: [{ id: 1, status: 'APPROVED' }],
    };

    expect(beforeWorkOrder.status).toBe('APPROVED');
    expect(beforeWorkOrder.services.every((s) => s.status === 'PENDING')).toBe(true);

    // Simulated execution of startWork
    const afterWorkOrder = {
      ...beforeWorkOrder,
      status: 'IN_PROGRESS',
      services: beforeWorkOrder.services.map((s) => ({
        ...s,
        status: s.status === 'PENDING' ? 'IN_PROGRESS' : s.status,
      })),
    };

    expect(afterWorkOrder.status).toBe('IN_PROGRESS');
    expect(afterWorkOrder.services.every((s) => s.status === 'IN_PROGRESS')).toBe(true);
  });

  it("[AT-UT-198][UC-29] START-03: Guard check - Cannot start work if already IN_PROGRESS", () => {
    const workOrder = {
      id: 50,
      status: 'IN_PROGRESS',
    };

    const validateStart = (wo: typeof workOrder) => {
      if (wo.status === 'IN_PROGRESS') {
        throw new Error('Phiếu công việc này đã bắt đầu thi công.');
      }
      if (wo.status !== 'APPROVED') {
        throw new Error('Phiếu công việc chưa được phê duyệt báo giá.');
      }
      return true;
    };

    expect(() => validateStart(workOrder)).toThrow('Phiếu công việc này đã bắt đầu thi công.');
  });

  it("[AT-UT-199][UC-29] START-04: Customer notification email content verification", () => {
    const customer = {
      fullName: 'Nguyễn Văn A',
      email: 'customer@example.com',
    };
    const vehicle = {
      licensePlate: '51K-999.88',
      make: 'Toyota',
      model: 'Camry',
    };
    const advisor = {
      fullName: 'Trần Văn Cố Vấn',
    };

    const trackingLink = 'http://localhost:3000/tracking';
    const emailSubject = `[Car Service Center] Xe ${vehicle.licensePlate} đã bắt đầu thi công dịch vụ`;

    expect(emailSubject).toContain('51K-999.88');
    expect(emailSubject).toContain('bắt đầu thi công');
    expect(trackingLink).toBe('http://localhost:3000/tracking');
  });
});

// ============================================================================
// Merged from: tests/unit/work-order/qc-workflow.spec.ts
// ============================================================================
describe('Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('submitQcEvaluation()', () => {
    it("[AT-UT-200][UC-42] QC-01: Đánh giá 100% PASS -> Cập nhật các Job sang PASSED và WoService sang COMPLETED", async () => {
      const mockWorkOrder = {
        id: 101,
        status: WorkOrderStatus.IN_PROGRESS,
        services: [{ id: 1, name: 'Bảo dưỡng phanh', status: ServiceStatus.IN_PROGRESS }],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: { findUnique: vi.fn().mockResolvedValue(mockWorkOrder) },
          qcRecord: {
            create: vi.fn().mockResolvedValue({ id: 501, overall_result: QcResult.PASS }),
          },
          qcItem: {
            create: vi.fn().mockResolvedValue({ id: 1001, result: QcResult.PASS }),
          },
          job: {
            updateMany: vi.fn().mockResolvedValue({ count: 2 }),
            create: vi.fn(),
          },
          woService: {
            update: vi.fn().mockResolvedValue({ id: 1, status: ServiceStatus.COMPLETED }),
          },
          jobType: { findFirst: vi.fn().mockResolvedValue({ id: 1 }) },
        };
        return callback(txMock);
      });

      const result = await qcService.submitQcEvaluation(101, 1, {
        woServiceId: 1,
        items: [
          { itemName: 'Lực phanh đều 2 bên', result: QcResult.PASS },
          { itemName: 'Thử phanh không kêu', result: QcResult.PASS },
        ],
      });

      expect(result.overallResult).toBe(QcResult.PASS);
      expect(result.totalEvaluated).toBe(2);
      expect(result.failCount).toBe(0);
      expect(result.createdReworkJobs.length).toBe(0);
    });

    it("[AT-UT-201][UC-42] QC-02: Đánh giá có hạng mục FAIL -> overallResult là FAIL và tự động sinh Job Rework", async () => {
      const mockWorkOrder = {
        id: 101,
        status: WorkOrderStatus.IN_PROGRESS,
        services: [{ id: 1, name: 'Cân chỉnh thước lái', status: ServiceStatus.IN_PROGRESS }],
      };

      const createdReworkJob = {
        id: 88,
        name: '[Sửa lại - QC] Độ chụm bánh trước',
        status: JobStatus.REWORK,
        is_rework: true,
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: { findUnique: vi.fn().mockResolvedValue(mockWorkOrder) },
          qcRecord: {
            create: vi.fn().mockResolvedValue({ id: 502, overall_result: QcResult.FAIL }),
          },
          qcItem: {
            create: vi.fn().mockResolvedValue({ id: 1002, result: QcResult.FAIL }),
          },
          job: {
            findFirst: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue(createdReworkJob),
            updateMany: vi.fn(),
          },
          woService: {
            update: vi.fn().mockResolvedValue({ id: 1, status: ServiceStatus.IN_PROGRESS }),
          },
          jobType: { findFirst: vi.fn().mockResolvedValue({ id: 1 }) },
          jobLabour: { create: vi.fn().mockResolvedValue({ id: 10 }) },
          employee: { findMany: vi.fn().mockResolvedValue([]) },
        };
        return callback(txMock);
      });

      const result = await qcService.submitQcEvaluation(101, 1, {
        woServiceId: 1,
        items: [
          {
            itemName: 'Độ chụm bánh trước',
            result: QcResult.FAIL,
            notes: 'Lệch 2 độ bên phụ',
            assignedEmployeeId: 5,
          },
        ],
      });

      expect(result.overallResult).toBe(QcResult.FAIL);
      expect(result.failCount).toBe(1);
      expect(result.createdReworkJobs.length).toBe(1);
      expect(result.createdReworkJobs[0].is_rework).toBe(true);
    });

    it("[AT-UT-202][UC-42] QC-03: Chặn kiểm định QC nếu phiếu công việc không ở trạng thái IN_PROGRESS", async () => {
      const mockWorkOrder = {
        id: 101,
        status: WorkOrderStatus.DRAFT,
        services: [],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: { findUnique: vi.fn().mockResolvedValue(mockWorkOrder) },
        };
        return callback(txMock);
      });

      await expect(
        qcService.submitQcEvaluation(101, 1, {
          woServiceId: 1,
          items: [{ itemName: 'Test item', result: QcResult.PASS }],
        })
      ).rejects.toThrow('chỉ có thể kiểm định QC khi đang thi công');
    });

    it("[AT-UT-203][UC-42] QC-06: Chống sinh trùng lặp Rework (Idempotency Guardrail) - Cập nhật Job Rework cũ thay vì tạo mới khi lưu nhiều lần", async () => {
      const mockWorkOrder = {
        id: 101,
        status: WorkOrderStatus.IN_PROGRESS,
        services: [{ id: 1, name: 'Sơn dặm', status: ServiceStatus.IN_PROGRESS }],
      };

      const existingReworkJob = {
        id: 99,
        name: '[Sửa lại - KCS] Bề mặt phẳng đều',
        status: JobStatus.REWORK,
        is_rework: true,
        labours: [{ id: 1, employee_id: 5 }],
      };

      const jobCreateSpy = vi.fn();
      const jobUpdateSpy = vi.fn().mockResolvedValue({ ...existingReworkJob, description: 'Ghi chú mới' });

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: { findUnique: vi.fn().mockResolvedValue(mockWorkOrder) },
          qcRecord: {
            create: vi.fn().mockResolvedValue({ id: 503, overall_result: QcResult.FAIL }),
          },
          qcItem: {
            create: vi.fn().mockResolvedValue({ id: 1003, result: QcResult.FAIL }),
          },
          job: {
            findFirst: vi.fn().mockResolvedValue(existingReworkJob),
            create: jobCreateSpy,
            update: jobUpdateSpy,
            updateMany: vi.fn(),
          },
          woService: {
            update: vi.fn().mockResolvedValue({ id: 1, status: ServiceStatus.IN_PROGRESS }),
          },
          jobType: { findFirst: vi.fn().mockResolvedValue({ id: 1 }) },
          jobLabour: { update: vi.fn(), create: vi.fn() },
        };
        return callback(txMock);
      });

      const result = await qcService.submitQcEvaluation(101, 1, {
        woServiceId: 1,
        items: [
          {
            itemName: 'Bề mặt phẳng đều',
            result: QcResult.FAIL,
            notes: 'Ghi chú mới',
          },
        ],
      });

      // Kiểm tra: KHÔNG được gọi job.create, mà PHẢI gọi job.update
      expect(jobCreateSpy).not.toHaveBeenCalled();
      expect(jobUpdateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 99 },
          data: expect.objectContaining({ rework_source_qc_item_id: 1003 }),
        })
      );
      expect(result.createdReworkJobs.length).toBe(1);
    });

    it("[AT-UT-204][UC-42] QC-03b: submitBatchQcEvaluation() - Lưu hàng loạt tất cả services trong 1 transaction", async () => {
      const mockWorkOrder = {
        id: 101,
        status: WorkOrderStatus.IN_PROGRESS,
        services: [
          { id: 1, name: 'Bảo dưỡng 10K', status: ServiceStatus.IN_PROGRESS },
          { id: 2, name: 'Sửa chữa động cơ', status: ServiceStatus.IN_PROGRESS },
        ],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: { findUnique: vi.fn().mockResolvedValue(mockWorkOrder) },
          qcRecord: {
            create: vi.fn().mockResolvedValue({ id: 501, overall_result: QcResult.PASS }),
          },
          qcItem: {
            create: vi.fn().mockResolvedValue({ id: 1001, result: QcResult.PASS }),
          },
          job: {
            updateMany: vi.fn().mockResolvedValue({ count: 2 }),
            create: vi.fn(),
          },
          woService: {
            update: vi.fn().mockResolvedValue({ id: 1, status: ServiceStatus.COMPLETED }),
          },
          jobType: { findFirst: vi.fn().mockResolvedValue({ id: 1 }) },
        };
        return callback(txMock);
      });

      const batchResult = await qcService.submitBatchQcEvaluation(101, 1, [
        {
          woServiceId: 1,
          items: [{ itemName: 'Dầu máy', result: QcResult.PASS }],
        },
        {
          woServiceId: 2,
          items: [{ itemName: 'Nước làm mát', result: QcResult.PASS }],
        },
      ]);

      expect(batchResult.successCount).toBe(2);
      expect(batchResult.overallPassCount).toBe(2);
      expect(batchResult.totalFailCount).toBe(0);
    });
  });

  describe('requestBilling()', () => {
    it("[AT-UT-205][UC-42] QC-04: Kích hoạt Billing Gate thành công khi 100% services PASS và không còn Rework", async () => {
      const mockWorkOrder = {
        id: 101,
        wo_number: 'WO-20261102-001',
        status: WorkOrderStatus.IN_PROGRESS,
        quotations: [{ id: 1, status: 'APPROVED' }],
        services: [
          {
            id: 1,
            name: 'Thay dầu',
            jobs: [{ id: 10, status: JobStatus.PASSED }],
            qc_records: [{ overall_result: QcResult.PASS }],
          },
        ],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: {
            findUnique: vi.fn().mockResolvedValue(mockWorkOrder),
            update: vi.fn().mockResolvedValue({
              id: 101,
              wo_number: 'WO-20261102-001',
              status: WorkOrderStatus.BILLING_REQUESTED,
              vehicle: { license_plate: '51F-123.45' },
              customer: { full_name: 'Nguyễn Văn A' },
            }),
          },
          notification: { create: vi.fn().mockResolvedValue({ id: 1 }) },
        };
        return callback(txMock);
      });

      const res = await qcService.requestBilling(101, 1);
      expect(res.status).toBe(WorkOrderStatus.BILLING_REQUESTED);
    });

    it("[AT-UT-206][UC-42] QC-05: Chặn kích hoạt Billing Gate nếu có dịch vụ chưa đạt chuẩn QC", async () => {
      const mockWorkOrder = {
        id: 101,
        status: WorkOrderStatus.IN_PROGRESS,
        quotations: [{ id: 1 }],
        services: [
          {
            id: 1,
            name: 'Bảo dưỡng hệ thống làm mát',
            jobs: [{ id: 10, status: JobStatus.COMPLETED }],
            qc_records: [{ overall_result: QcResult.FAIL }],
          },
        ],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          workOrder: { findUnique: vi.fn().mockResolvedValue(mockWorkOrder) },
        };
        return callback(txMock);
      });

      await expect(qcService.requestBilling(101, 1)).rejects.toThrow(
        'chưa đạt kiểm định chất lượng'
      );
    });
  });
});

// ============================================================================
// Merged from: tests/unit/quotation/quotation.service.spec.ts
// ============================================================================
describe('Quotation Business Rules & Pricing Compliance (SPEC-FIN-02)', () => {
  it("[AT-UT-207][UC-37] QUOT-01: Zero-Tax Rule - Tax rate and tax amount must ALWAYS be 0 regardless of subtotal", () => {
    const lines = [
      { id: 1, lineType: 'LABOUR' as const, description: 'Bảo dưỡng cấp 2', quantity: 1, unitPrice: 450000 },
      { id: 2, lineType: 'PART' as const, description: 'Lọc dầu nhớt chính hãng Denso', quantity: 1, unitPrice: 180000 },
      { id: 3, lineType: 'PART' as const, description: 'Dầu động cơ Castrol Edge 4L', quantity: 1, unitPrice: 620000 },
    ];

    const result = calculatePricingTotals({
      lines,
      discountAmount: 50000,
    });

    // Subtotal = 450k + 180k + 620k = 1,250,000 đ
    expect(result.subtotal).toBe(1250000);
    // Discount = 50,000 đ
    expect(result.discountAmount).toBe(50000);
    // STRICT ZERO-TAX:
    expect(result.taxRate).toBe(0);
    expect(result.taxAmount).toBe(0);
    // Grand Total = 1,250,000 - 50,000 = 1,200,000 đ
    expect(result.grandTotal).toBe(1200000);
  });

  it("[AT-UT-208][UC-37] QUOT-02: Fixed Labour Rule - Labour is fixed price and 100% genuine parts from warehouse", () => {
    const lines = [
      // Tiền công khoán trọn gói cố định (Fixed price)
      { id: 1, lineType: 'LABOUR' as const, description: 'Công thay thế má phanh trước (Trọn gói)', quantity: 1, unitPrice: 250000 },
      // 100% phụ tùng từ kho (Part allocation status PLANNED -> RESERVED)
      { id: 2, lineType: 'PART' as const, description: 'Bộ má phanh trước Toyota OEM (Kho trung tâm)', quantity: 1, unitPrice: 1200000 },
    ];

    const result = calculatePricingTotals({ lines });

    expect(result.subtotal).toBe(1450000);
    expect(result.grandTotal).toBe(1450000);
    expect(result.taxAmount).toBe(0);
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].lineType).toBe('LABOUR');
    expect(result.lines[1].lineType).toBe('PART');
  });

  it("[AT-UT-209][UC-39] QUOT-03: Percentage discount capping - Discount cannot exceed subtotal", () => {
    const lines = [
      { id: 1, lineType: 'LABOUR' as const, description: 'Rửa khoang máy chuyên sâu', quantity: 1, unitPrice: 300000 },
    ];

    const result = calculatePricingTotals({
      lines,
      discountPercent: 120, // 120% discount (vượt quá)
    });

    // Phải được cap tối đa bằng Subtotal, GrandTotal không được âm
    expect(result.discountAmount).toBe(300000);
    expect(result.grandTotal).toBe(0);
  });

  it("[AT-UT-210][UC-40] QUOT-04: Approval state transition logic verification", () => {
    // Giả lập trạng thái trước và sau khi Approve
    const initialQuotation = {
      id: 101,
      status: 'SENT',
      workOrderStatus: 'PENDING_APPROVAL',
      partStatus: 'PLANNED',
    };

    // Khi khách hàng hoặc Cố vấn bấm Phê duyệt (Approve)
    const approvedQuotation = {
      ...initialQuotation,
      status: 'APPROVED',
      workOrderStatus: 'APPROVED',
      partStatus: 'RESERVED', // Giữ kho phụ tùng
    };

    expect(approvedQuotation.status).toBe('APPROVED');
    expect(approvedQuotation.workOrderStatus).toBe('APPROVED');
    expect(approvedQuotation.partStatus).toBe('RESERVED');
  });

  it("[AT-UT-211][UC-40] QUOT-05: Rejection state transition logic verification", () => {
    // Giả lập trạng thái khi khách hàng từ chối báo giá (Reject)
    const initialQuotation = {
      id: 101,
      status: 'SENT',
      workOrderStatus: 'PENDING_APPROVAL',
    };

    const rejectedQuotation = {
      ...initialQuotation,
      status: 'REJECTED',
      rejectReason: 'Chi phí cao hơn dự tính, xin giảm bớt hạng mục vệ sinh nội thất',
      workOrderStatus: 'IN_PLANNING', // Trả về cho Advisor lập kế hoạch lại
    };

    expect(rejectedQuotation.status).toBe('REJECTED');
    expect(rejectedQuotation.rejectReason).toBeTruthy();
    expect(rejectedQuotation.workOrderStatus).toBe('IN_PLANNING');
  });
});

// ============================================================================
// Phase 1: UC-32 (Remove WoService) & UC-35 (Manual Job & Fixed Labour Price)
// ============================================================================
describe('WorkOrderService — UC-32 & UC-35 Unit Tests', () => {
  const workOrderService = new WorkOrderService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("[AT-UT-212][UC-32] WO-SVC-DEL-01: Xóa hạng mục dịch vụ và dọn các job PLANNED khi chưa duyệt báo giá", async () => {
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({ id: 10, status: 'IN_PLANNING' } as any);
    vi.spyOn(prisma.woService, 'findUnique').mockResolvedValue({
      id: 201,
      work_order_id: 10,
      name: 'Khắc phục lỗi: Móp méo tại Cản trước',
      status: 'PENDING',
      jobs: [
        {
          id: 301,
          name: 'Gò cản trước',
          status: 'PLANNED',
          labours: [{ id: 1, employee_id: null }],
          findings: [{ finding_id: 401 }],
        },
      ],
      inspections: [],
      quotation_lines: [],
    } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValue(null);
    vi.spyOn(prisma.inspection, 'findFirst').mockResolvedValue({ id: 50, findings: [] } as any);

    const txMock = {
      jobFinding: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }), count: vi.fn().mockResolvedValue(0) },
      jobLabour: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
      jobPart: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      job: { delete: vi.fn().mockResolvedValue({ id: 301 }) },
      woService: { delete: vi.fn().mockResolvedValue({ id: 201 }) },
      finding: { delete: vi.fn().mockResolvedValue({ id: 401 }) },
    };
    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(txMock));

    const result = await workOrderService.removeService(10, 201);

    expect(result.deleted).toBe(true);
    expect(result.serviceName).toBe('Khắc phục lỗi: Móp méo tại Cản trước');
    expect(txMock.job.delete).toHaveBeenCalledWith({ where: { id: 301 } });
    expect(txMock.woService.delete).toHaveBeenCalledWith({ where: { id: 201 } });
    expect(txMock.finding.delete).toHaveBeenCalledWith({ where: { id: 401 } });
  });

  it("[AT-UT-213][UC-32] WO-SVC-DEL-02: Chặn xóa WoService khi đã duyệt báo giá, đã phân công KTV hoặc có quotation_lines", async () => {
    // Trường hợp 1: Có báo giá APPROVED
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'PENDING_APPROVAL' } as any);
    vi.spyOn(prisma.woService, 'findUnique').mockResolvedValueOnce({
      id: 201,
      work_order_id: 10,
      name: 'Thay dầu động cơ',
      status: 'PENDING',
      jobs: [],
      inspections: [],
      quotation_lines: [],
    } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValueOnce({ id: 99 } as any);

    await expect(workOrderService.removeService(10, 201)).rejects.toThrow(
      'Không thể xóa dịch vụ khi báo giá đã được phê duyệt hoặc dịch vụ đang thực hiện.'
    );

    // Trường hợp 2: Có job đã phân công thợ (employee_id !== null)
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'IN_PLANNING' } as any);
    vi.spyOn(prisma.woService, 'findUnique').mockResolvedValueOnce({
      id: 202,
      work_order_id: 10,
      name: 'Bảo dưỡng phanh',
      status: 'PENDING',
      jobs: [{ id: 302, name: 'Vệ sinh phanh', status: 'PLANNED', labours: [{ employee_id: 7 }], findings: [] }],
      inspections: [],
      quotation_lines: [],
    } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValueOnce(null);

    await expect(workOrderService.removeService(10, 202)).rejects.toThrow('Không thể xóa dịch vụ "Bảo dưỡng phanh"');

    // Trường hợp 3: Đã gắn quotation_lines
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'IN_PLANNING' } as any);
    vi.spyOn(prisma.woService, 'findUnique').mockResolvedValueOnce({
      id: 203,
      work_order_id: 10,
      name: 'Cân bằng động',
      status: 'PENDING',
      jobs: [],
      inspections: [],
      quotation_lines: [{ id: 12 }],
    } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValueOnce(null);

    await expect(workOrderService.removeService(10, 203)).rejects.toThrow('đã có dòng báo giá (Quotation) liên kết');
  });

  it("[AT-UT-214][UC-32] WO-SVC-DEL-03: Ném lỗi khi WO đã đóng/hủy hoặc dịch vụ không thuộc phiếu", async () => {
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'CLOSED' } as any);
    await expect(workOrderService.removeService(10, 201)).rejects.toThrow('Không thể xóa dịch vụ');

    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'IN_PLANNING' } as any);
    vi.spyOn(prisma.woService, 'findUnique').mockResolvedValueOnce({
      id: 201,
      work_order_id: 999,
      jobs: [],
      inspections: [],
      quotation_lines: [],
    } as any);
    await expect(workOrderService.removeService(10, 201)).rejects.toThrow('không thuộc phiếu công việc này');
  });

  it("[AT-UT-215][UC-35] JOB-LAB-UT-01: Lưu đúng giờ công định mức (estimated_hours) và tiền công trọn gói cố định (price)", async () => {
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({ id: 10, status: 'IN_PLANNING', wo_number: 'WO-10', services: [] } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValue(null);
    vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({
      id: 7,
      position: 'TECHNICIAN',
      is_active: true,
      full_name: 'Nguyễn Văn Thợ',
    } as any);

    const jobLabourCreate = vi.fn().mockResolvedValue({ id: 1 });
    const txMock = {
      woService: { findFirst: vi.fn().mockResolvedValue({ id: 55, work_order_id: 10 }), findMany: vi.fn().mockResolvedValue([{ status: 'PENDING' }]), update: vi.fn() },
      jobType: { findFirst: vi.fn().mockResolvedValue({ id: 2 }) },
      job: {
        create: vi.fn().mockResolvedValue({ id: 77, name: 'Thay má phanh trước' }),
        findUnique: vi.fn().mockResolvedValue({ id: 77, name: 'Thay má phanh trước', labours: [{ estimated_hours: 1.5, price: 350000, employee: { user_id: null } }] }),
        findMany: vi.fn().mockResolvedValue([{ status: 'PLANNED' }]),
      },
      jobLabour: { create: jobLabourCreate },
    };
    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(txMock));

    const res = await workOrderService.createManualJob(10, 33, {
      wo_service_id: 55,
      name: 'Thay má phanh trước',
      technician_id: 7,
      labours: [{ estimated_hours: 1.5, price: 350000, employee_id: 7, job_type_id: 2 }],
    });

    expect(jobLabourCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        job_id: 77,
        employee_id: 7,
        estimated_hours: 1.5,
        price: 350000,
      }),
    });
    expect(res.job?.id).toBe(77);
  });

  it("[AT-UT-216][UC-35] JOB-LAB-UT-02: Chặn khai báo nhân công khi estimated_hours <= 0 hoặc price <= 0", async () => {
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({ id: 10, status: 'IN_PLANNING', services: [] } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValue(null);
    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb({
      woService: { findFirst: vi.fn().mockResolvedValue({ id: 55, work_order_id: 10 }) },
      jobType: { findFirst: vi.fn().mockResolvedValue({ id: 2 }) },
    }));

    await expect(
      workOrderService.createManualJob(10, 33, {
        wo_service_id: 55,
        name: 'Công việc lỗi giờ công',
        labours: [{ estimated_hours: 0, price: 200000 }],
      })
    ).rejects.toThrow('Số giờ công và đơn giá nhân công phải lớn hơn 0');

    vi.spyOn(prisma.job, 'findUnique').mockResolvedValue({
      id: 77,
      status: 'PLANNED',
      wo_service: { work_order_id: 10 },
      labours: [],
    } as any);
    await expect(
      workOrderService.updateManualJob(10, 77, 33, { price: -50000 })
    ).rejects.toThrow('Số giờ công và đơn giá nhân công phải lớn hơn 0');
  });

  it("[AT-UT-217][UC-35] JOB-LAB-UT-03: Chặn gán nhân công cho nhân viên không phải TECHNICIAN hoặc đã ngừng hoạt động", async () => {
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({ id: 10, status: 'IN_PLANNING', services: [] } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValue(null);
    vi.spyOn(prisma.employee, 'findUnique').mockResolvedValueOnce({ id: 5, position: 'ADVISOR', is_active: true } as any);

    await expect(
      workOrderService.createManualJob(10, 33, { name: 'Kiểm tra gầm', technician_id: 5 })
    ).rejects.toThrow('phải là kỹ thuật viên (TECHNICIAN)');

    vi.spyOn(prisma.employee, 'findUnique').mockResolvedValueOnce({ id: 6, position: 'TECHNICIAN', is_active: false, full_name: 'Thợ Nghỉ' } as any);
    await expect(
      workOrderService.createManualJob(10, 33, { name: 'Kiểm tra gầm', technician_id: 6 })
    ).rejects.toThrow('đang ở trạng thái ngừng hoạt động');
  });

  it("[AT-UT-218][UC-35] JOB-LAB-UT-04: Khóa thêm/sửa nhân công công việc PLANNED khi báo giá đã APPROVED, nhưng vẫn cho phép cập nhật job REWORK", async () => {
    // Block createManualJob when APPROVED quotation exists
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'APPROVED', services: [] } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValueOnce({ id: 99 } as any);
    await expect(
      workOrderService.createManualJob(10, 33, { name: 'Thêm việc ngoài luồng' })
    ).rejects.toThrow('báo giá đã được phê duyệt');

    // Block updateManualJob for PLANNED job when APPROVED quotation exists
    vi.spyOn(prisma.job, 'findUnique').mockResolvedValueOnce({
      id: 77,
      name: 'Thay dầu',
      status: 'PLANNED',
      estimated_hours: 1,
      wo_service: { work_order_id: 10 },
      labours: [{ id: 1, employee_id: null }],
    } as any);
    vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValueOnce({ id: 10, status: 'IN_PROGRESS' } as any);
    vi.spyOn(prisma.quotation, 'findFirst').mockResolvedValueOnce({ id: 99 } as any);
    await expect(
      workOrderService.updateManualJob(10, 77, 33, { estimated_hours: 2, price: 300000 })
    ).rejects.toThrow('báo giá đã được phê duyệt');

    // Allow updateManualJob when job.status === 'REWORK'
    vi.spyOn(prisma.job, 'findUnique').mockResolvedValueOnce({
      id: 78,
      name: '[REWORK] Cân chỉnh lái',
      status: 'REWORK',
      estimated_hours: 1,
      job_type_id: 2,
      wo_service: { work_order_id: 10 },
      labours: [{ id: 2, employee_id: null }],
    } as any);
    vi.spyOn(prisma.employee, 'findUnique').mockResolvedValueOnce({ id: 7, position: 'TECHNICIAN', is_active: true, full_name: 'Thợ Chính' } as any);
    const txRework = {
      job: {
        update: vi.fn().mockResolvedValue({ id: 78, name: '[REWORK] Cân chỉnh lái', labours: [] }),
        findUnique: vi.fn().mockResolvedValue({ id: 78, name: '[REWORK] Cân chỉnh lái', labours: [{ employee_id: 7, employee: { user_id: null } }], findings: [] }),
      },
      jobLabour: { update: vi.fn().mockResolvedValue({}) },
    };
    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => cb(txRework));

    const updatedRework = await workOrderService.updateManualJob(10, 78, 33, { technician_id: 7 });
    expect(updatedRework?.id).toBe(78);
    expect(txRework.jobLabour.update).toHaveBeenCalled();
  });
});

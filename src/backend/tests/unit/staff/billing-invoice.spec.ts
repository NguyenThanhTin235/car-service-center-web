import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildInvoiceLinesFromQuotations } from '../../../src/utils/invoice-builder.util';
import { invoiceService } from '../../../src/services/invoice.service';
import prisma from '../../../src/utils/prisma';
import { WorkOrderStatus, InvoiceStatus, QcResult, JobStatus } from '@prisma/client';
import { WorkOrderService } from '../../../src/services/work-order.service';

// Mock from tests/unit/billing/job-part-return-billing.spec.ts
vi.mock('../../../src/utils/prisma', () => ({
  default: prismaMock,
}));

// Mock from tests/unit/billing/job-part-return-billing.spec.ts
vi.mock('../../../src/services/notification.service', () => ({
  notificationService: {
    sendEmail: vi.fn().mockResolvedValue(true),
    notifyAndEmail: vi.fn().mockResolvedValue(undefined),
    sendInAppToRoles: vi.fn().mockResolvedValue(undefined),
    sendInApp: vi.fn().mockResolvedValue(undefined),
  },
}));

// ============================================================================
// Merged from: tests/unit/billing/invoice-builder.spec.ts
// ============================================================================
describe('Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27)', () => {
  it("[AT-UT-458][UC-27] INV-BLD-01: Lấy chính xác các dòng từ báo giá cuối cùng khách đã duyệt (tránh bị chồng báo giá / duplicate lines)", () => {
    const mockApprovedQuotes = [
      {
        id: 1,
        quotation_number: 'QUO-WO01-01',
        quotation_type: 'PRIMARY',
        status: 'APPROVED',
        discount_amount: 50000,
        created_at: new Date('2026-11-01T08:00:00Z'),
        approved_at: new Date('2026-11-01T09:00:00Z'),
        lines: [
          {
            id: 101,
            line_type: 'LABOUR',
            description: 'Công thay dầu động cơ',
            quantity: 1,
            snapshot_unit_price: 150000,
            wo_service_id: 10,
            job_id: 20,
          },
          {
            id: 102,
            line_type: 'PART',
            description: 'Dầu Castrol 5W-30',
            quantity: 4,
            snapshot_unit_price: 120000,
            wo_service_id: 10,
            job_id: 20,
          },
        ],
      },
      {
        id: 2,
        quotation_number: 'QUO-WO01-02',
        quotation_type: 'SUPPLEMENTARY',
        status: 'APPROVED',
        discount_amount: 30000,
        created_at: new Date('2026-11-02T10:00:00Z'),
        approved_at: new Date('2026-11-02T11:00:00Z'),
        lines: [
          {
            id: 103,
            line_type: 'PART',
            description: 'Lọc gió điều hòa (Bản điều chỉnh cuối cùng)',
            quantity: 1,
            snapshot_unit_price: 250000,
            wo_service_id: 11,
            job_id: 21,
          },
        ],
      },
    ];

    const result = buildInvoiceLinesFromQuotations(mockApprovedQuotes);

    // Chỉ lấy báo giá cuối cùng QUO-WO01-02
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].description).toBe('Lọc gió điều hòa (Bản điều chỉnh cuối cùng)');
    expect(result.subtotal).toBe(250000);
    expect(result.defaultDiscount).toBe(30000);
    expect(result.totalAmount).toBe(220000);
    expect(result.amountDue).toBe(220000);
    expect(result.taxAmount).toBe(0);
    expect(result.sourceQuotationNumbers).toEqual(['QUO-WO01-02']);
  });

  it("[AT-UT-459][UC-27] INV-BLD-02: Bỏ qua các báo giá không ở trạng thái APPROVED (ví dụ REJECTED, DRAFT)", () => {
    const mockQuotes = [
      {
        id: 1,
        quotation_number: 'QUO-WO02-01',
        status: 'APPROVED',
        discount_amount: 0,
        lines: [
          {
            id: 201,
            line_type: 'LABOUR',
            description: 'Tiền công kiểm tra',
            quantity: 1,
            snapshot_unit_price: 100000,
          },
        ],
      },
      {
        id: 2,
        quotation_number: 'QUO-WO02-02',
        status: 'REJECTED',
        discount_amount: 50000,
        lines: [
          {
            id: 202,
            line_type: 'PART',
            description: 'Bugi bạch kim (Khách từ chối)',
            quantity: 4,
            snapshot_unit_price: 300000,
          },
        ],
      },
    ];

    const result = buildInvoiceLinesFromQuotations(mockQuotes);

    expect(result.lines).toHaveLength(1);
    expect(result.subtotal).toBe(100000);
    expect(result.sourceQuotationNumbers).toEqual(['QUO-WO02-01']);
  });

  it("[AT-UT-460][UC-27] INV-BLD-03: Áp dụng đối soát số lượng phụ tùng thực tế xuất dùng (Case D: used = issued - returned)", () => {
    const mockQuotes = [
      {
        id: 1,
        quotation_number: 'QUO-WO03-01',
        status: 'APPROVED',
        discount_amount: 0,
        lines: [
          {
            id: 301,
            line_type: 'PART',
            description: 'Bugi Denso Iridium',
            quantity: 4, // Dự kiến 4 cái
            snapshot_unit_price: 200000,
            job_part: {
              planned_quantity: 4,
              issued_quantity: 4,
              returned_quantity: 2, // Thực tế hoàn trả kho 2 cái -> thực dùng = 2
            },
          },
        ],
      },
    ];

    const result = buildInvoiceLinesFromQuotations(mockQuotes);

    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].quantity).toBe(2);
    expect(result.lines[0].plannedQuantity).toBe(4);
    expect(result.lines[0].isAdjustedFromQuotation).toBe(true);
    expect(result.lines[0].amount).toBe(400000); // 2 * 200.000 = 400.000
    expect(result.subtotal).toBe(400000);
    expect(result.reconciliationNotes.length).toBeGreaterThan(0);
    expect(result.reconciliationNotes[0]).toContain('Số lượng thực dùng là 2');
  });

  it("[AT-UT-461][UC-27] INV-BLD-03B: Khi hoàn trả toàn bộ phụ tùng về kho (status RETURNED, issued=0), hóa đơn giảm về 0đ", () => {
    const mockQuotes = [
      {
        id: 1,
        quotation_number: 'QUO-WO03B-01',
        status: 'APPROVED',
        discount_amount: 0,
        lines: [
          {
            id: 302,
            line_type: 'PART',
            description: 'Lọc gió động cơ',
            quantity: 2,
            snapshot_unit_price: 250000,
            job_part: {
              status: 'RETURNED',
              planned_quantity: 2,
              issued_quantity: 0,
              returned_quantity: 2,
            },
          },
          {
            id: 303,
            line_type: 'LABOUR',
            description: 'Công kiểm tra động cơ',
            quantity: 1,
            snapshot_unit_price: 300000,
          },
        ],
      },
    ];

    const result = buildInvoiceLinesFromQuotations(mockQuotes);

    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].quantity).toBe(0);
    expect(result.lines[0].amount).toBe(0);
    expect(result.lines[0].isAdjustedFromQuotation).toBe(true);
    expect(result.subtotal).toBe(300000);
    expect(result.totalAmount).toBe(300000);
    expect(result.reconciliationNotes.length).toBe(1);
    expect(result.reconciliationNotes[0]).toContain('Đã hoàn trả toàn bộ về kho');
  });

  it("[AT-UT-462][UC-27] INV-BLD-04: Đảm bảo chiết khấu mặc định không vượt quá tổng tiền Subtotal", () => {
    const mockQuotes = [
      {
        id: 1,
        quotation_number: 'QUO-WO04-01',
        status: 'APPROVED',
        discount_amount: 500000, // Chiết khấu lớn hơn tổng bill
        lines: [
          {
            id: 401,
            line_type: 'LABOUR',
            description: 'Vệ sinh khoang máy',
            quantity: 1,
            snapshot_unit_price: 300000,
          },
        ],
      },
    ];

    const result = buildInvoiceLinesFromQuotations(mockQuotes);

    expect(result.subtotal).toBe(300000);
    expect(result.defaultDiscount).toBe(300000); // Bị chặn bằng Subtotal
    expect(result.totalAmount).toBe(0);
    expect(result.amountDue).toBe(0);
  });

  it("[AT-UT-463][UC-27] INV-BLD-05: Đảm bảo toàn vẹn tính truy vết (BR-INV-01: quotationLineId, woServiceId, jobId)", () => {
    const mockQuotes = [
      {
        id: 1,
        quotation_number: 'QUO-WO05-01',
        status: 'APPROVED',
        discount_amount: 0,
        lines: [
          {
            id: 501,
            line_type: 'PACKAGE',
            description: 'Gói bảo dưỡng cấp 4 vạn',
            quantity: 1,
            snapshot_unit_price: 2500000,
            wo_service_id: 100,
            job_id: 200,
          },
        ],
      },
    ];

    const result = buildInvoiceLinesFromQuotations(mockQuotes);

    const line = result.lines[0];
    expect(line.quotationLineId).toBe(501);
    expect(line.woServiceId).toBe(100);
    expect(line.jobId).toBe(200);
    expect(line.lineType).toBe('PACKAGE');
    expect(line.sortOrder).toBe(0);
  });
});

// ============================================================================
// Merged from: tests/unit/billing/invoice-guards.spec.ts
// ============================================================================
describe('Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('assertBillableWorkOrder()', () => {
    it("[AT-UT-464][UC-27] INV-GRD-01: Báo lỗi 404 khi không tìm thấy phiếu công việc", async () => {
      vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue(null);

      await expect(invoiceService.assertBillableWorkOrder(999)).rejects.toThrow(
        'Không tìm thấy phiếu công việc'
      );
    });

    it("[AT-UT-465][UC-27] INV-GRD-02: Báo lỗi 422 khi Work Order chưa ở trạng thái BILLING_REQUESTED", async () => {
      vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({
        id: 10,
        status: WorkOrderStatus.IN_PROGRESS,
        quotations: [],
        services: [],
        invoices: [],
      } as any);

      await expect(invoiceService.assertBillableWorkOrder(10)).rejects.toThrow(
        'chỉ có thể tạo hóa đơn khi ở trạng thái Chờ thanh toán'
      );
    });

    it("[AT-UT-466][UC-27] INV-GRD-03: Báo lỗi 422 khi Work Order đã có một hóa đơn active (DRAFT/ISSUED/PAID)", async () => {
      vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({
        id: 10,
        status: WorkOrderStatus.BILLING_REQUESTED,
        invoices: [
          {
            id: 201,
            invoice_number: 'INV-202611-001',
            status: InvoiceStatus.DRAFT,
          },
        ],
        quotations: [{ id: 1 }],
        services: [],
      } as any);

      await expect(invoiceService.assertBillableWorkOrder(10)).rejects.toThrow(
        'Phiếu công việc đã có hóa đơn'
      );
    });

    it("[AT-UT-467][UC-27] INV-GRD-04: Báo lỗi 422 khi Work Order chưa có báo giá nào được duyệt (APPROVED)", async () => {
      vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({
        id: 10,
        status: WorkOrderStatus.BILLING_REQUESTED,
        invoices: [],
        quotations: [], // Chưa có approved quote
        services: [],
      } as any);

      await expect(invoiceService.assertBillableWorkOrder(10)).rejects.toThrow(
        'chưa có báo giá nào được khách hàng phê duyệt'
      );
    });

    it("[AT-UT-468][UC-27] INV-GRD-05: Báo lỗi 422 khi có dịch vụ chưa đạt nghiệm thu QC", async () => {
      vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({
        id: 10,
        status: WorkOrderStatus.BILLING_REQUESTED,
        invoices: [],
        quotations: [{ id: 1, status: 'APPROVED' }],
        services: [
          {
            id: 1,
            name: 'Bảo dưỡng gầm',
            qc_records: [{ overall_result: QcResult.FAIL }],
            jobs: [],
          },
        ],
      } as any);

      await expect(invoiceService.assertBillableWorkOrder(10)).rejects.toThrow(
        'chưa đạt nghiệm thu chất lượng'
      );
    });

    it("[AT-UT-469][UC-27] INV-GRD-06: Báo lỗi 422 khi còn công việc đang ở trạng thái REWORK hoặc PLANNED", async () => {
      vi.spyOn(prisma.workOrder, 'findUnique').mockResolvedValue({
        id: 10,
        status: WorkOrderStatus.BILLING_REQUESTED,
        invoices: [],
        quotations: [{ id: 1, status: 'APPROVED' }],
        services: [
          {
            id: 1,
            name: 'Sơn dặm cánh cửa',
            qc_records: [{ overall_result: QcResult.PASS }],
            jobs: [
              { id: 101, status: JobStatus.REWORK }, // Còn job rework
            ],
          },
        ],
      } as any);

      await expect(invoiceService.assertBillableWorkOrder(10)).rejects.toThrow(
        'đang trong vòng lặp làm lại (Rework)'
      );
    });
  });

  describe('updateDraft()', () => {
    it("[AT-UT-470][UC-27] INV-GRD-07: Chặn chỉnh sửa chiết khấu khi hóa đơn không ở trạng thái DRAFT", async () => {
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          invoice: {
            findUnique: vi.fn().mockResolvedValue({
              id: 201,
              status: InvoiceStatus.ISSUED, // Đã phát hành -> khóa sửa
              lines: [],
            }),
          },
        };
        return callback(txMock);
      });

      await expect(
        invoiceService.updateDraft(201, 1, { discountAmount: 100000, discountReason: 'Khách quen' })
      ).rejects.toThrow('Chỉ có thể chỉnh sửa chiết khấu khi ở trạng thái Nháp (DRAFT)');
    });

    it("[AT-UT-471][UC-27] INV-GRD-07B: Chặn lưu chiết khấu khi số tiền vượt quá tổng tiền dịch vụ", async () => {
      const updateSpy = vi.fn();
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          invoice: {
            findUnique: vi.fn().mockResolvedValue({
              id: 201,
              status: InvoiceStatus.DRAFT,
              discount_amount: 0,
              discount_reason: null,
              total_amount: 500000,
              notes: null,
              lines: [
                { line_type: 'LABOR', description: 'Thay nhớt', quantity: 1, unit_price: 500000, sort_order: 1 },
              ],
            }),
            update: updateSpy,
          },
        };
        return callback(txMock);
      });

      await expect(
        invoiceService.updateDraft(201, 1, { discountAmount: 600000, discountReason: 'Giảm lố' })
      ).rejects.toThrow('Số tiền chiết khấu không được vượt quá tổng tiền dịch vụ');
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-472][UC-27] INV-GRD-07C: Chặn lưu chiết khấu khi tỷ lệ % nằm ngoài khoảng 0% - 100%", async () => {
      const updateSpy = vi.fn();
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          invoice: {
            findUnique: vi.fn().mockResolvedValue({
              id: 201,
              status: InvoiceStatus.DRAFT,
              discount_amount: 0,
              discount_reason: null,
              total_amount: 500000,
              notes: null,
              lines: [
                { line_type: 'LABOR', description: 'Thay nhớt', quantity: 1, unit_price: 500000, sort_order: 1 },
              ],
            }),
            update: updateSpy,
          },
        };
        return callback(txMock);
      });

      await expect(
        invoiceService.updateDraft(201, 1, { discountPercent: 120, discountReason: 'Vượt 100%' })
      ).rejects.toThrow('Tỷ lệ chiết khấu phải nằm trong khoảng từ 0% đến 100%');
      expect(updateSpy).not.toHaveBeenCalled();
    });
  });

  describe('issueInvoice()', () => {
    it("[AT-UT-473][UC-27] INV-GRD-08: Chặn phát hành khi hóa đơn không ở trạng thái DRAFT", async () => {
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          invoice: {
            findUnique: vi.fn().mockResolvedValue({
              id: 201,
              status: InvoiceStatus.PAID,
            }),
          },
        };
        return callback(txMock);
      });

      await expect(invoiceService.issueInvoice(201, 1)).rejects.toThrow(
        'Chỉ có thể phát hành khi đang ở trạng thái Nháp (DRAFT)'
      );
    });
  });

  describe('cancelInvoice()', () => {
    it("[AT-UT-474][UC-27] INV-GRD-09: Chặn hủy khi hóa đơn đã ở trạng thái PAID", async () => {
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          invoice: {
            findUnique: vi.fn().mockResolvedValue({
              id: 201,
              status: InvoiceStatus.PAID,
              payments: [],
            }),
          },
        };
        return callback(txMock);
      });

      await expect(invoiceService.cancelInvoice(201, 1, 'Hủy nhầm')).rejects.toThrow(
        'Không thể hủy hóa đơn đã thanh toán thành công'
      );
    });

    it("[AT-UT-475][UC-27] INV-GRD-10: Chặn hủy khi hóa đơn đã có khoản thanh toán thành công được ghi nhận", async () => {
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          invoice: {
            findUnique: vi.fn().mockResolvedValue({
              id: 201,
              status: InvoiceStatus.ISSUED,
              payments: [{ id: 1, status: 'SUCCESS' }],
            }),
          },
        };
        return callback(txMock);
      });

      await expect(invoiceService.cancelInvoice(201, 1, 'Hủy')).rejects.toThrow(
        'Không thể hủy hóa đơn đã có khoản thanh toán thành công'
      );
    });
  });
});

// ============================================================================
// Merged from: tests/unit/billing/job-part-return-billing.spec.ts
// ============================================================================
const { prismaMock } = vi.hoisted(() => {
  const mock: any = {
    workOrder: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    job: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    woService: {
      update: vi.fn(),
    },
    jobPart: {
      findMany: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    inventoryItem: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
  };
  mock.$transaction = vi.fn(async (cb: (tx: any) => Promise<any>) => cb(mock));
  return { prismaMock: mock };
});




describe('TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn', () => {
  let workOrderService: WorkOrderService;

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (cb: (tx: any) => Promise<any>) => cb(prismaMock));
    workOrderService = new WorkOrderService();
  });

  it("[AT-UT-476][UC-36] Hoàn tất job giảm số lượng thực dùng từ 3 xuống 1 gửi Notification đúng schema và tính lại hóa đơn chính xác", async () => {
    prismaMock.workOrder.findUnique.mockResolvedValue({
      id: 22,
      wo_number: 'WO-261128-002',
      status: 'IN_PROGRESS',
      customer_id: 52,
      advisor_id: 10,
      customer: { id: 52, full_name: 'Nguyễn Văn A' },
      vehicle: { id: 5, license_plate: '51F-123.45' },
      advisor: { id: 10, full_name: 'Lê Cố Vấn' },
    });

    prismaMock.job.findUnique.mockResolvedValue({
      id: 100,
      wo_service_id: 30,
      name: 'a2',
      status: 'IN_PROGRESS',
      wo_service: { id: 30, work_order_id: 22 },
    });

    prismaMock.job.update.mockResolvedValue({
      id: 100,
      status: 'COMPLETED',
      job_type: null,
      labours: [],
    });

    prismaMock.job.findMany.mockResolvedValue([{ status: 'COMPLETED' }]);
    prismaMock.woService.update.mockResolvedValue({ id: 30, status: 'COMPLETED' });

    const originalJobPart = {
      id: 77,
      job_id: 100,
      item_id: 9,
      status: 'ISSUED',
      is_warranty: false,
      planned_quantity: 3,
      issued_quantity: 3,
      returned_quantity: 0,
      unit_price: 350000,
      item: {
        id: 9,
        sku: 'MAT-01',
        on_hand: 10,
        average_cost: 200000,
        part_category: { name: 'Thảm lót sàn (bộ)' },
      },
    };
    prismaMock.jobPart.findMany.mockResolvedValue([originalJobPart]);

    let updatedJobPartState: any = { ...originalJobPart };
    prismaMock.jobPart.update.mockImplementation(async ({ data }: any) => {
      updatedJobPartState = { ...updatedJobPartState, ...data };
      return updatedJobPartState;
    });

    prismaMock.inventoryItem.update.mockResolvedValue({ id: 9, on_hand: 12 });
    prismaMock.stockMovement.create.mockResolvedValue({ id: 1 });
    prismaMock.notification.create.mockResolvedValue({ id: 1 });

    await workOrderService.updateJobStatus(22, 100, 'COMPLETED', [
      { jobPartId: 77, usedQuantity: 1 },
    ]);

    // 1. Không tạo thêm dòng JobPart dư thừa, giữ nguyên dòng gốc với returned_quantity = 2
    expect(prismaMock.jobPart.create).not.toHaveBeenCalled();
    expect(prismaMock.jobPart.update).toHaveBeenCalledWith({
      where: { id: 77 },
      data: {
        status: 'USED',
        issued_quantity: 3,
        returned_quantity: 2,
      },
    });

    // 2. Hoàn kho +2 vào tồn kho & ghi nhận StockMovement(RETURN)
    expect(prismaMock.inventoryItem.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: { on_hand: 12 },
    });
    expect(prismaMock.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          item_id: 9,
          movement_type: 'RETURN',
          quantity: 2,
          balance_after: 12,
        }),
      })
    );

    // 3. Notification dùng notification_type + entity_type/entity_id hợp lệ (không dùng type/link)
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        user_id: 52,
        notification_type: 'GENERAL',
        title: 'Hoàn trả phụ tùng thừa về kho',
        entity_type: 'WORK_ORDER',
        entity_id: 22,
      }),
    });
    const notifArg = prismaMock.notification.create.mock.calls[0][0].data;
    expect(notifArg).not.toHaveProperty('type');
    expect(notifArg).not.toHaveProperty('link');

    // 4. Đối soát hóa đơn từ dòng báo giá đã duyệt tính đúng thực dùng = 1 (350.000đ)
    const invoiceCalc = buildInvoiceLinesFromQuotations([
      {
        id: 1,
        quotation_number: 'QUO-261128-001',
        status: 'APPROVED',
        discount_amount: 0,
        lines: [
          {
            id: 501,
            line_type: 'PART',
            description: 'Thảm lót sàn (bộ)',
            quantity: 3,
            snapshot_unit_price: 350000,
            job_part: updatedJobPartState,
          },
        ],
      },
    ]);

    expect(invoiceCalc.lines[0].quantity).toBe(1);
    expect(invoiceCalc.lines[0].amount).toBe(350000);
    expect(invoiceCalc.subtotal).toBe(350000);
    expect(invoiceCalc.totalAmount).toBe(350000);
    expect(invoiceCalc.reconciliationNotes[0]).toContain(
      'Số lượng thực dùng là 1 (dự kiến 3, xuất 3, hoàn 2)'
    );
  });

  it("[AT-UT-477][UC-36] Chuyển job thẳng từ PLANNED -> COMPLETED khi phụ tùng đang RESERVED/PLANNED vẫn kiểm tra và trừ tồn kho on_hand", async () => {
    prismaMock.workOrder.findUnique.mockResolvedValue({
      id: 23,
      wo_number: 'WO-261203-010',
      status: 'APPROVED',
      customer_id: 52,
      advisor_id: 10,
      customer: { id: 52, full_name: 'Nguyễn Văn A' },
      vehicle: { id: 5, license_plate: '51F-123.45' },
      advisor: { id: 10, full_name: 'Lê Cố Vấn' },
    });
    prismaMock.workOrder.update.mockResolvedValue({ id: 23, status: 'IN_PROGRESS' });
    prismaMock.job.findUnique.mockResolvedValue({
      id: 101,
      wo_service_id: 31,
      name: 'Thay bơm nước',
      status: 'PLANNED',
      wo_service: { id: 31, work_order_id: 23 },
    });
    prismaMock.job.update.mockResolvedValue({
      id: 101,
      status: 'COMPLETED',
      job_type: null,
      labours: [],
    });
    prismaMock.job.findMany.mockResolvedValue([{ status: 'COMPLETED' }]);
    prismaMock.woService.update.mockResolvedValue({ id: 31, status: 'COMPLETED' });

    const reservedPart = {
      id: 88,
      job_id: 101,
      item_id: 15,
      status: 'RESERVED',
      is_warranty: false,
      planned_quantity: 2,
      issued_quantity: 0,
      returned_quantity: 0,
      unit_price: 500000,
      item: {
        id: 15,
        sku: 'BOM-15',
        on_hand: 5,
        reorder_level: 1,
        average_cost: 300000,
        part_category: { name: 'Bơm nước' },
      },
    };
    prismaMock.jobPart.findMany.mockResolvedValue([reservedPart]);
    prismaMock.jobPart.update.mockResolvedValue({ ...reservedPart, status: 'USED', issued_quantity: 2 });
    prismaMock.inventoryItem.update.mockResolvedValue({ id: 15, on_hand: 3 });
    prismaMock.stockMovement.create.mockResolvedValue({ id: 2 });

    await workOrderService.updateJobStatus(23, 101, 'COMPLETED');

    expect(prismaMock.inventoryItem.update).toHaveBeenCalledWith({
      where: { id: 15 },
      data: { on_hand: 3 },
    });
    expect(prismaMock.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          item_id: 15,
          movement_type: 'ISSUE',
          quantity: -2,
          balance_after: 3,
        }),
      })
    );
  });

  it("[AT-UT-478][UC-36] Chặn chuyển thẳng PLANNED -> COMPLETED nếu tồn kho on_hand không đủ số lượng cần xuất", async () => {
    prismaMock.workOrder.findUnique.mockResolvedValue({
      id: 24,
      wo_number: 'WO-261203-011',
      status: 'APPROVED',
      customer_id: 52,
      advisor_id: 10,
    });
    prismaMock.workOrder.update.mockResolvedValue({ id: 24, status: 'IN_PROGRESS' });
    prismaMock.job.findUnique.mockResolvedValue({
      id: 102,
      wo_service_id: 32,
      name: 'Thay bơm nước',
      status: 'PLANNED',
      wo_service: { id: 32, work_order_id: 24 },
    });
    prismaMock.jobPart.findMany.mockResolvedValue([
      {
        id: 89,
        job_id: 102,
        item_id: 16,
        status: 'RESERVED',
        planned_quantity: 2,
        issued_quantity: 0,
        item: {
          id: 16,
          sku: 'BOM-16',
          on_hand: 0,
          part_category: { name: 'Bơm nước làm mát' },
        },
      },
    ]);

    await expect(
      workOrderService.updateJobStatus(24, 102, 'COMPLETED')
    ).rejects.toThrow(/thiếu phụ tùng trong kho/i);
    expect(prismaMock.job.update).not.toHaveBeenCalled();
    expect(prismaMock.inventoryItem.update).not.toHaveBeenCalled();
  });
});

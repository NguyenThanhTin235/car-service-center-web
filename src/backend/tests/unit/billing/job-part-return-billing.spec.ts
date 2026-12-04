import { describe, it, expect, vi, beforeEach } from 'vitest';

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

vi.mock('../../../src/utils/prisma', () => ({
  default: prismaMock,
}));

vi.mock('../../../src/services/notification.service', () => ({
  notificationService: {
    sendEmail: vi.fn().mockResolvedValue(true),
    notifyAndEmail: vi.fn().mockResolvedValue(undefined),
    sendInAppToRoles: vi.fn().mockResolvedValue(undefined),
    sendInApp: vi.fn().mockResolvedValue(undefined),
  },
}));

import { WorkOrderService } from '../../../src/services/work-order.service';
import { buildInvoiceLinesFromQuotations } from '../../../src/utils/invoice-builder.util';

describe('TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn', () => {
  let workOrderService: WorkOrderService;

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (cb: (tx: any) => Promise<any>) => cb(prismaMock));
    workOrderService = new WorkOrderService();
  });

  it('Hoàn tất job giảm số lượng thực dùng từ 3 xuống 1 gửi Notification đúng schema và tính lại hóa đơn chính xác', async () => {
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

  it('Chuyển job thẳng từ PLANNED -> COMPLETED khi phụ tùng đang RESERVED/PLANNED vẫn kiểm tra và trừ tồn kho on_hand', async () => {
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

  it('Chặn chuyển thẳng PLANNED -> COMPLETED nếu tồn kho on_hand không đủ số lượng cần xuất', async () => {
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

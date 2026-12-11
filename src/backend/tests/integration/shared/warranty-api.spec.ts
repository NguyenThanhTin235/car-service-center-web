import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';
import { notificationService } from '../../../src/services/notification.service';

vi.mock('../../../src/services/notification.service', () => ({
  notificationService: {
    sendEmail: vi.fn().mockResolvedValue(true),
    notifyAndEmail: vi.fn().mockResolvedValue(undefined),
    sendInAppToRoles: vi.fn().mockResolvedValue({ count: 0, userIds: [] }),
    sendInApp: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: vi.fn(), findFirst: vi.fn() },
    vehicle: { findUnique: vi.fn(), findFirst: vi.fn() },
    workOrder: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    appointment: {
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
    },
    appointmentService: { createMany: vi.fn() },
    service: { findMany: vi.fn() },
    intakeRecord: { findFirst: vi.fn(), create: vi.fn() },
    intakeService: { createMany: vi.fn() },
    quotation: { findMany: vi.fn(), create: vi.fn(), count: vi.fn() },
    invoice: { findUnique: vi.fn(), update: vi.fn() },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
    $transaction: vi.fn(),
  },
}));

describe('Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85)', () => {
  const customerToken = generateToken({
    id: 100,
    email: 'owner@gmail.com',
    fullName: 'Nguyễn Chủ Xe',
    roles: ['CUSTOMER'],
  });
  const otherCustomerToken = generateToken({
    id: 101,
    email: 'stranger@gmail.com',
    fullName: 'Người Khác',
    roles: ['CUSTOMER'],
  });
  const saToken = generateToken({
    id: 20,
    email: 'sa@autocare.vn',
    fullName: 'Cố vấn Dịch vụ',
    roles: ['SA'],
  });
  const deskToken = generateToken({
    id: 30,
    email: 'desk@autocare.vn',
    fullName: 'Nhân viên Quầy',
    roles: ['DESK STAFF'],
  });

  const mockAuth = (id: number, roleName: string, permissions: string[] = []) => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id,
      email: `${roleName.toLowerCase()}@autocare.vn`,
      full_name: roleName,
      is_active: true,
      roles: [
        {
          role: {
            name: roleName,
            is_active: true,
            is_assignable_permissions: true,
            portal_scope: roleName === 'CUSTOMER' ? 'CUSTOMER' : 'INTERNAL',
            permissions: permissions.map((code) => ({ permission: { code } })),
          },
        },
      ],
    });
  };

  const recentCompletedDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  const expiredCompletedDate = new Date('2020-01-01T10:00:00Z');

  beforeEach(() => {
    vi.resetAllMocks();
    (prisma.auditLog.create as any).mockResolvedValue({});
    (notificationService.sendEmail as any).mockResolvedValue(true);
    (notificationService.notifyAndEmail as any).mockResolvedValue(undefined);
    (notificationService.sendInAppToRoles as any).mockResolvedValue({ count: 0, userIds: [] });
    (notificationService.sendInApp as any).mockResolvedValue(undefined);
  });

  it("[AT-API-204][UC-81] WRT-API-01: GET /api/warranty/lookup trả 400 khi thiếu tham số và 404 khi không tìm thấy xe (UC-81)", async () => {
    mockAuth(100, 'CUSTOMER');
    const missingParam = await request(app)
      .get('/api/warranty/lookup')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(missingParam.status).toBe(400);

    (prisma.vehicle.findFirst as any).mockResolvedValueOnce(null);
    const notFound = await request(app)
      .get('/api/warranty/lookup?licensePlate=51Z-99999')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(notFound.status).toBe(404);
  });

  it("[AT-API-205][UC-81] WRT-API-02: GET /api/warranty/lookup trả VALID/EXPIRED cho chính chủ xe (200) và chặn CUSTOMER khác (403) (UC-81)", async () => {
    const vehicleMock = {
      id: 50,
      license_plate: '51G-12345',
      make: 'Toyota',
      model: 'Vios',
      year: 2022,
      color: 'Trắng',
      customer_id: 100,
      customer: { id: 100, full_name: 'Nguyễn Chủ Xe', phone: '0901234567' },
    };

    // Foreign customer -> 403
    mockAuth(101, 'CUSTOMER');
    (prisma.vehicle.findFirst as any).mockResolvedValueOnce(vehicleMock);
    const foreignRes = await request(app)
      .get('/api/warranty/lookup?licensePlate=51G-12345')
      .set('Authorization', `Bearer ${otherCustomerToken}`);
    expect(foreignRes.status).toBe(403);

    // Owner -> 200 with 1 VALID service + 1 EXPIRED part
    mockAuth(100, 'CUSTOMER');
    (prisma.vehicle.findFirst as any).mockResolvedValueOnce(vehicleMock);
    (prisma.workOrder.findMany as any).mockResolvedValueOnce([
      {
        id: 500,
        wo_number: 'WO-2026-500',
        order_type: 'NORMAL',
        status: 'RELEASED',
        release: { released_at: recentCompletedDate },
        services: [
          {
            id: 601,
            name: 'Bảo dưỡng phanh',
            pricing_type: 'CUSTOM',
            warranty_months: 6,
            service: { id: 1, name: 'Bảo dưỡng phanh', warranty_months: 6 },
            jobs: [
              {
                id: 701,
                is_warranty: false,
                parts: [
                  {
                    id: 801,
                    item_id: 11,
                    status: 'ISSUED',
                    is_warranty: false,
                    warranty_months: 12,
                    item: { sku: 'BOSCH-BRK', part_category: { name: 'Má phanh' }, brand: { name: 'Bosch' } },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 400,
        wo_number: 'WO-2020-400',
        order_type: 'NORMAL',
        status: 'CLOSED',
        release: { released_at: expiredCompletedDate },
        services: [
          {
            id: 602,
            name: 'Thay nhớt định kỳ',
            pricing_type: 'CUSTOM',
            warranty_months: 3,
            service: null,
            jobs: [],
          },
        ],
      },
    ]);

    const ownerRes = await request(app)
      .get('/api/warranty/lookup?licensePlate=51G-12345')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.hasHistory).toBe(true);
    expect(ownerRes.body.data.summary.validItems).toBe(2);
    expect(ownerRes.body.data.summary.expiredItems).toBe(1);
  });

  it("[AT-API-206][UC-82,UC-83] WRT-API-03: GET /api/warranty/vehicles/:vehicleId/eligibility validate ID (400) và trả kết quả cho SA (200)", async () => {
    mockAuth(20, 'SA');
    const badId = await request(app)
      .get('/api/warranty/vehicles/abc/eligibility')
      .set('Authorization', `Bearer ${saToken}`);
    expect(badId.status).toBe(400);

    (prisma.vehicle.findUnique as any).mockResolvedValueOnce({
      id: 50,
      license_plate: '51G-12345',
      make: 'Toyota',
      model: 'Vios',
      customer_id: 100,
      customer: { id: 100, full_name: 'Nguyễn Chủ Xe', phone: '0901234567' },
    });
    (prisma.workOrder.findMany as any).mockResolvedValueOnce([]);

    const emptyHistory = await request(app)
      .get('/api/warranty/vehicles/50/eligibility')
      .set('Authorization', `Bearer ${saToken}`);
    expect(emptyHistory.status).toBe(200);
    expect(emptyHistory.body.data.hasHistory).toBe(false);
  });

  it("[AT-API-207][UC-83] WRT-API-04: GET /api/warranty/vehicles/:vehicleId/history chặn CUSTOMER (403) và cho phép SA lấy phiếu gốc (200) (UC-83)", async () => {
    mockAuth(100, 'CUSTOMER');
    const custRes = await request(app)
      .get('/api/warranty/vehicles/50/history')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custRes.status).toBe(403);

    mockAuth(20, 'SA');
    (prisma.workOrder.findMany as any).mockResolvedValueOnce([
      {
        id: 500,
        wo_number: 'WO-2026-500',
        status: 'RELEASED',
        order_type: 'NORMAL',
        release: { released_at: recentCompletedDate },
        updated_at: recentCompletedDate,
        services: [{ id: 601, name: 'Bảo dưỡng phanh', warranty_months: 6 }],
      },
    ]);

    const saRes = await request(app)
      .get('/api/warranty/vehicles/50/history')
      .set('Authorization', `Bearer ${saToken}`);
    expect(saRes.status).toBe(200);
    expect(saRes.body.data).toHaveLength(1);
    expect(saRes.body.data[0].woNumber).toBe('WO-2026-500');
  });

  it("[AT-API-208][UC-82] WRT-API-05: POST /api/appointments với is_warranty=true chặn xe hết bảo hành (400) và tạo lịch hẹn bảo hành khi còn hạn (201) (UC-82)", async () => {
    mockAuth(100, 'CUSTOMER', ['booking.appointment.create']);

    // Missing warranty_item_ids -> Joi 400
    const missingItems = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        vehicle_id: 50,
        scheduled_date: '2027-12-01',
        scheduled_time: '09:00',
        is_warranty: true,
        symptoms_description: 'Phanh kêu rít sau bảo dưỡng',
      });
    expect(missingItems.status).toBe(400);

    // Valid warranty booking -> 201
    (prisma.user.findUnique as any).mockImplementation(async ({ where }: any) => {
      if (where?.id === 100) {
        return {
          id: 100,
          full_name: 'Nguyễn Chủ Xe',
          email: 'owner@gmail.com',
          is_active: true,
          roles: [{ role: { name: 'CUSTOMER', is_active: true, is_assignable_permissions: true, portal_scope: 'CUSTOMER', permissions: [{ permission: { code: 'booking.appointment.create' } }] } }],
        };
      }
      return null;
    });
    (prisma.vehicle.findUnique as any).mockResolvedValue({
      id: 50,
      license_plate: '51G-12345',
      make: 'Toyota',
      model: 'Vios',
      customer_id: 100,
      customer: { id: 100, full_name: 'Nguyễn Chủ Xe', phone: '0901234567' },
    });
    (prisma.appointment.findFirst as any).mockResolvedValueOnce(null);
    (prisma.appointment.count as any).mockResolvedValueOnce(0);
    (prisma.workOrder.findMany as any).mockResolvedValueOnce([
      {
        id: 500,
        wo_number: 'WO-2026-500',
        order_type: 'NORMAL',
        status: 'RELEASED',
        release: { released_at: recentCompletedDate },
        services: [
          { id: 601, name: 'Bảo dưỡng phanh', pricing_type: 'FIXED', warranty_months: 6, jobs: [] },
        ],
      },
    ]);
    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 100,
            full_name: 'Nguyễn Chủ Xe',
            email: 'owner@gmail.com',
          }),
        },
        appointment: {
          create: vi.fn().mockResolvedValue({
            id: 77,
            customer_id: 100,
            vehicle_id: 50,
            is_warranty: true,
            status: 'REQUESTED',
            scheduled_date: new Date('2027-12-01'),
            scheduled_time: new Date('1970-01-01T09:00:00Z'),
            notes: '[ĐẶT LỊCH BẢO HÀNH]',
          }),
        },
        appointmentService: { createMany: vi.fn() },
        service: { findMany: vi.fn().mockResolvedValue([]) },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    );

    const okRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        vehicle_id: 50,
        scheduled_date: '2027-12-01',
        scheduled_time: '09:00',
        is_warranty: true,
        warranty_item_ids: ['SERVICE-601'],
        symptoms_description: 'Phanh kêu rít khi rà thắng',
      });
    expect(okRes.status, JSON.stringify(okRes.body)).toBe(201);
    expect(okRes.body.data.is_warranty).toBe(true);
  });

  it("[AT-API-209][UC-83] WRT-API-06: POST /api/intake với intakeType=WARRANTY bắt buộc parentWorkOrderId (400) và tiếp nhận bảo hành thành công (201) (UC-83)", async () => {
    mockAuth(30, 'DESK STAFF');

    const missingParentRes = await request(app)
      .post('/api/intake')
      .set('Authorization', `Bearer ${deskToken}`)
      .send({
        customerId: 100,
        vehicleId: 50,
        intakeType: 'WARRANTY',
        arrivedAt: '2026-12-09T08:30:00.000Z',
        symptoms: 'Rung giật phanh',
      });
    expect(missingParentRes.status).toBe(400);

    (prisma.vehicle.findUnique as any).mockResolvedValue({
      id: 50,
      license_plate: '51G-12345',
      make: 'Toyota',
      model: 'Vios',
      customer_id: 100,
      customer: { id: 100, full_name: 'Nguyễn Chủ Xe', phone: '0901234567' },
    });
    (prisma.workOrder.findMany as any).mockResolvedValueOnce([
      {
        id: 500,
        wo_number: 'WO-2026-500',
        order_type: 'NORMAL',
        status: 'RELEASED',
        release: { released_at: recentCompletedDate },
        services: [
          { id: 601, name: 'Bảo dưỡng phanh', pricing_type: 'FIXED', warranty_months: 6, jobs: [] },
        ],
      },
    ]);
    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        user: { findUnique: vi.fn().mockResolvedValue({ id: 100, full_name: 'Nguyễn Chủ Xe' }) },
        vehicle: { findUnique: vi.fn().mockResolvedValue({ id: 50, customer_id: 100 }) },
        intakeRecord: {
          findFirst: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({
            id: 88,
            customer_id: 100,
            vehicle_id: 50,
            intake_type: 'WARRANTY',
            status: 'QUEUED',
            notes: '[TIẾP NHẬN BẢO HÀNH] Phiếu dịch vụ gốc: #WO-2026-500',
          }),
        },
        workOrder: {
          findUnique: vi.fn().mockResolvedValue({ id: 500, wo_number: 'WO-2026-500', vehicle_id: 50 }),
        },
        intakeService: { createMany: vi.fn() },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    );

    const okIntake = await request(app)
      .post('/api/intake')
      .set('Authorization', `Bearer ${deskToken}`)
      .send({
        customerId: 100,
        vehicleId: 50,
        intakeType: 'WARRANTY',
        arrivedAt: '2026-12-09T08:30:00.000Z',
        parentWorkOrderId: 500,
        warrantyItemIds: ['SERVICE-601'],
        symptoms: 'Rung giật phanh khi chạy chậm',
      });
    expect(okIntake.status, JSON.stringify(okIntake.body)).toBe(201);
    expect(okIntake.body.data.intake_type).toBe('WARRANTY');
  });

  it("[AT-API-210][UC-84] WRT-API-07: Báo giá có cả hạng mục bảo hành (0đ) và hạng mục tính phí tự động phân loại WorkOrder thành MIXED (UC-84)", async () => {
    mockAuth(20, 'SA');
    const txWoUpdate = vi.fn().mockResolvedValue({});

    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        workOrder: {
          findUnique: vi.fn().mockResolvedValue({
            id: 600,
            wo_number: 'WO-2026-600',
            order_type: 'NORMAL',
            status: 'IN_PLANNING',
            vehicle: { id: 50, license_plate: '51G-12345', vehicle_size: 'MEDIUM' },
            customer: { id: 100, full_name: 'Nguyễn Chủ Xe' },
            services: [
              {
                id: 1,
                name: 'Bảo hành má phanh',
                pricing_type: 'FIXED',
                service: { id: 10, fixed_price: 500000 },
                jobs: [{ id: 11, name: 'Kiểm tra bảo hành', is_warranty: true, labours: [], parts: [] }],
              },
              {
                id: 2,
                name: 'Thay gạt mưa phát sinh',
                pricing_type: 'FIXED',
                service: { id: 11, fixed_price: 350000 },
                jobs: [{ id: 12, name: 'Thay cần gạt mưa', is_warranty: false, labours: [], parts: [] }],
              },
            ],
          }),
          update: txWoUpdate,
        },
        quotation: {
          findMany: vi.fn().mockResolvedValue([]),
          create: vi.fn().mockResolvedValue({
            id: 901,
            quotation_number: 'QUO-WO-2026-600-01',
            work_order_id: 600,
            status: 'DRAFT',
            subtotal: 350000,
            discount_amount: 0,
            tax_amount: 0,
            grand_total: 350000,
            created_at: new Date(),
            created_by: { id: 20, full_name: 'SA', phone: null },
            approved_by: null,
            lines: [
              {
                id: 1,
                line_type: 'PACKAGE',
                description: '[Bảo hành] Bảo hành má phanh',
                quantity: 1,
                snapshot_unit_price: 0,
                amount: 0,
                sort_order: 0,
              },
              {
                id: 2,
                line_type: 'PACKAGE',
                description: 'Thay gạt mưa phát sinh',
                quantity: 1,
                snapshot_unit_price: 350000,
                amount: 350000,
                sort_order: 1,
              },
            ],
          }),
        },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    );

    const res = await request(app)
      .post('/api/quotations/work-orders/600')
      .set('Authorization', `Bearer ${saToken}`)
      .send({});

    expect([200, 201]).toContain(res.status);
    expect(txWoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 600 },
        data: { order_type: 'MIXED' },
      })
    );
    expect(res.body.data.grandTotal ?? res.body.data.grand_total).toBe(350000);
  });

  it("[AT-API-211][UC-85] WRT-API-08: POST /api/invoices/:id/issue với hóa đơn bảo hành 0đ tự động chuyển Invoice -> PAID và WorkOrder -> FINANCIAL_CLEARED (UC-85)", async () => {
    mockAuth(30, 'DESK STAFF');
    const txWoUpdate = vi.fn().mockResolvedValue({});
    const txInvUpdate = vi.fn().mockResolvedValue({
      id: 950,
      invoice_number: 'INV-202612-001',
      status: 'PAID',
      total_amount: 0,
      amount_due: 0,
      issued_at: new Date(),
      paid_at: new Date(),
    });

    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        invoice: {
          findUnique: vi.fn().mockResolvedValue({
            id: 950,
            invoice_number: 'INV-202612-001',
            status: 'DRAFT',
            total_amount: 0,
            work_order_id: 601,
            work_order: {
              id: 601,
              wo_number: 'WO-2026-601',
              status: 'BILLING_REQUESTED',
              advisor_id: 20,
              customer_id: 100,
              customer: { id: 100, full_name: 'Nguyễn Chủ Xe', email: 'owner@gmail.com' },
              vehicle: { id: 50, license_plate: '51G-12345', make: 'Toyota', model: 'Vios' },
              advisor: { id: 20, full_name: 'Cố vấn Dịch vụ' },
            },
          }),
          update: txInvUpdate,
        },
        workOrder: { update: txWoUpdate },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    );

    const res = await request(app)
      .post('/api/invoices/950/issue')
      .set('Authorization', `Bearer ${deskToken}`);

    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(txInvUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 950 },
        data: expect.objectContaining({ status: 'PAID', amount_due: 0 }),
      })
    );
    expect(txWoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 601 },
        data: { status: 'FINANCIAL_CLEARED' },
      })
    );
  });
});

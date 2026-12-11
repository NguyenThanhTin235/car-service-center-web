import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';

// Mock from tests/integration/work-order-api.spec.ts
vi.mock('../../../src/utils/prisma', () => {
  return {
    __esModule: true,
    default: {
      user: {
        findUnique: vi.fn(),
      },
      workOrder: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      intakeRecord: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      woService: {
        create: vi.fn(),
        updateMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        delete: vi.fn(),
        aggregate: vi.fn(),
      },
      quotation: {
        findFirst: vi.fn(),
      },
      inspection: {
        findFirst: vi.fn(),
      },
      employee: {
        findUnique: vi.fn(),
      },
      jobType: {
        findFirst: vi.fn(),
      },
      jobLabour: {
        create: vi.fn(),
        update: vi.fn(),
      },
      job: {
        findUnique: vi.fn(),
        updateMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      jobPart: {
        findMany: vi.fn(),
        update: vi.fn(),
      },
      service: {
        findUnique: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  };
});

// ============================================================================
// Merged from: tests/integration/work-order-api.spec.ts
// ============================================================================
describe('Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29)', () => {
  const saToken = generateToken({
    id: 33,
    email: 'advisor@carservice.vn',
    fullName: 'Hoàng Cố Vấn',
    roles: ['SA'],
  });

  const customerToken = generateToken({
    id: 88,
    email: 'khachhang@gmail.com',
    fullName: 'Khách Hàng A',
    roles: ['CUSTOMER'],
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29)', () => {
    it("[AT-API-104][UC-15] WO-API-01: Cố vấn dịch vụ tạo Work Order thành công từ Intake QUEUED", async () => {
      // Mock auth SA
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      const mockWorkOrder = {
        id: 50,
        wo_number: 'WO-261101-001',
        status: 'DRAFT',
        customer_id: 1,
        vehicle_id: 2,
        advisor_id: 33,
        source_type: 'WALK_IN',
        created_at: new Date(),
      };

      (prisma.workOrder.findFirst as any).mockResolvedValue(null);

      (prisma.$transaction as any).mockImplementation(async (callback: any) => {
        const tx = {
          intakeRecord: {
            findUnique: vi.fn().mockResolvedValue({
              id: 101,
              status: 'QUEUED',
              customer_id: 1,
              vehicle_id: 2,
              intake_type: 'WALK_IN',
              customer: { id: 1 },
              vehicle: { id: 2 },
              services: [],
            }),
            update: vi.fn().mockResolvedValue({ id: 101, status: 'CONVERTED' }),
          },
          workOrder: {
            count: vi.fn().mockResolvedValue(0),
            findFirst: vi.fn().mockResolvedValue(null), // Xe không có WO mở
            create: vi.fn().mockResolvedValue(mockWorkOrder),
          },
        };
        return callback(tx);
      });

      const response = await request(app)
        .post('/api/work-orders')
        .set('Authorization', `Bearer ${saToken}`)
        .send({
          intakeRecordId: 101,
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.code).toBe(201);
      expect(response.body.data.id).toBe(50);
      expect(response.body.data.wo_number).toBe('WO-261101-001');
      expect(response.body.data.status).toBe('DRAFT');
    });

    it("[AT-API-105][UC-15] WO-API-02: Báo lỗi 400 khi body thiếu intakeRecordId", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      const response = await request(app)
        .post('/api/work-orders')
        .set('Authorization', `Bearer ${saToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors.intakeRecordId).toBeDefined();
    });

    it("[AT-API-106][UC-15] WO-API-03: Báo lỗi 422 khi Intake không ở trạng thái QUEUED", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      (prisma.$transaction as any).mockImplementation(async (callback: any) => {
        const tx = {
          intakeRecord: {
            findUnique: vi.fn().mockResolvedValue({
              id: 101,
              status: 'CONVERTED', // Đã chuyển đổi rồi
              customer_id: 1,
              vehicle_id: 2,
            }),
          },
        };
        return callback(tx);
      });

      const response = await request(app)
        .post('/api/work-orders')
        .set('Authorization', `Bearer ${saToken}`)
        .send({ intakeRecordId: 101 });

      expect(response.status).toBe(422);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('không ở trạng thái chờ xử lý');
    });

    it("[AT-API-107][UC-15] WO-API-04: Chặn tài khoản CUSTOMER tạo Work Order -> 403 Forbidden", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 88,
        is_active: true,
        roles: [{ role: { name: 'CUSTOMER' } }],
      });

      const response = await request(app)
        .post('/api/work-orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ intakeRecordId: 101 });

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
    });
  });

  describe('GET /api/work-orders/:id (Chi tiết phiếu công việc - UC-26)', () => {
    it("[AT-API-108][UC-15] WO-API-05: Lấy thông tin chi tiết phiếu công việc thành công", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      const mockWoDetail = {
        id: 50,
        wo_number: 'WO-261101-001',
        status: 'IN_PLANNING',
        customer: { id: 1, full_name: 'Khách A', phone: '0901112233' },
        vehicle: { id: 2, license_plate: '51F-111.22' },
        services: [],
      };

      (prisma.workOrder.findUnique as any).mockResolvedValue(mockWoDetail);

      const response = await request(app)
        .get('/api/work-orders/50')
        .set('Authorization', `Bearer ${saToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(50);
      expect(response.body.data.wo_number).toBe('WO-261101-001');
    });

    it("[AT-API-109][UC-15] WO-API-06: Trả về 404 khi ID phiếu công việc không tồn tại", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      (prisma.workOrder.findUnique as any).mockResolvedValue(null);

      const response = await request(app)
        .get('/api/work-orders/99999')
        .set('Authorization', `Bearer ${saToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Không tìm thấy phiếu công việc');
    });
  });

  describe('POST /api/work-orders/:id/start-work (Bắt đầu thi công)', () => {
    it("[AT-API-110][UC-15] WO-API-07: Bắt đầu thi công thành công khi Work Order ở trạng thái APPROVED", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      const approvedWo = {
        id: 50,
        wo_number: 'WO-261101-001',
        status: 'APPROVED',
        quotations: [{ id: 1, status: 'APPROVED' }],
        services: [{ id: 101, status: 'PENDING', jobs: [] }],
        vehicle: { license_plate: '51F-111.22', make: 'Toyota', model: 'Camry' },
        customer: { full_name: 'Khách A', email: 'khach@example.com' },
        advisor: { full_name: 'Hoàng Cố Vấn' },
      };

      const updatedWo = {
        ...approvedWo,
        status: 'IN_PROGRESS',
      };

      (prisma.$transaction as any).mockImplementation(async (callback: any) => {
        const tx = {
          workOrder: {
            findUnique: vi.fn().mockResolvedValue(approvedWo),
            update: vi.fn().mockResolvedValue(updatedWo),
          },
          woService: {
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          job: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
          },
          jobPart: {
            findMany: vi.fn().mockResolvedValue([]),
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(tx);
      });

      const response = await request(app)
        .post('/api/work-orders/50/start-work')
        .set('Authorization', `Bearer ${saToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('IN_PROGRESS');
      expect(response.body.message).toContain('bắt đầu thi công');
    });

    it("[AT-API-111][UC-15] WO-API-08: Chặn bắt đầu thi công khi Work Order chưa được duyệt báo giá (DRAFT)", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      const draftWo = {
        id: 50,
        status: 'DRAFT',
      };

      (prisma.$transaction as any).mockImplementation(async (callback: any) => {
        const tx = {
          workOrder: {
            findUnique: vi.fn().mockResolvedValue(draftWo),
          },
        };
        return callback(tx);
      });

      const response = await request(app)
        .post('/api/work-orders/50/start-work')
        .set('Authorization', `Bearer ${saToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('chưa được phê duyệt báo giá');
    });
  });

  describe('GET /api/work-orders/my-tracking (UC-15: Khách hàng theo dõi tiến độ)', () => {
    it("[AT-API-112][UC-15] WO-API-09: Khách hàng tra cứu danh sách tiến độ sửa chữa của mình thành công", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 88,
        is_active: true,
        roles: [{ role: { name: 'CUSTOMER' } }],
      });

      const mockTrackingData = [
        {
          id: 50,
          woNumber: 'WO-261101-001',
          status: 'IN_PROGRESS',
          vehicle: { licensePlate: '51F-111.22' },
        },
      ];

      (prisma.workOrder.findMany as any).mockResolvedValue([
        {
          id: 50,
          wo_number: 'WO-261101-001',
          status: 'IN_PROGRESS',
          customer_id: 88,
          created_at: new Date(),
          updated_at: new Date(),
          vehicle: { id: 2, license_plate: '51F-111.22', make: 'Toyota', model: 'Camry', year: 2022, color: 'Trắng', vehicle_size: 'MEDIUM' },
          advisor: { id: 33, full_name: 'Hoàng Cố Vấn', phone: '0908889999' },
          check_in: null,
          services: [],
          inspections: [],
          quotations: [],
        },
      ]);

      const response = await request(app)
        .get('/api/work-orders/my-tracking')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Lấy danh sách tiến độ');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it("[AT-API-113][UC-15] WO-API-10: Chặn nhân viên (SA) truy cập endpoint /my-tracking của khách hàng", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      const response = await request(app)
        .get('/api/work-orders/my-tracking')
        .set('Authorization', `Bearer ${saToken}`);

      expect(response.status).toBe(403);
      expect(response.body.status).toBe('error');
    });
  });

  describe('DELETE /api/work-orders/:id/services/:serviceId & /jobs (UC-32 & UC-35)', () => {
    it("[AT-API-114][UC-32] WO-SVC-DEL-API-01: Xóa hạng mục dịch vụ trả 200 khi hợp lệ và 422 khi báo giá đã duyệt hoặc đang thi công", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      // Valid delete -> 200
      (prisma.workOrder.findUnique as any).mockResolvedValueOnce({ id: 50, status: 'IN_PLANNING' });
      (prisma.woService.findUnique as any).mockResolvedValueOnce({
        id: 201,
        work_order_id: 50,
        name: 'Bảo dưỡng phanh',
        status: 'PENDING',
        jobs: [],
        inspections: [],
        quotation_lines: [],
      });
      (prisma.quotation.findFirst as any).mockResolvedValueOnce(null);
      (prisma.inspection.findFirst as any).mockResolvedValueOnce({ id: 1, findings: [] });
      (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
        cb({
          woService: { delete: vi.fn().mockResolvedValue({ id: 201 }) },
        })
      );

      const okRes = await request(app)
        .delete('/api/work-orders/50/services/201')
        .set('Authorization', `Bearer ${saToken}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.success).toBe(true);

      // Blocked when APPROVED -> 422
      (prisma.workOrder.findUnique as any).mockResolvedValueOnce({ id: 50, status: 'APPROVED' });
      (prisma.woService.findUnique as any).mockResolvedValueOnce({
        id: 202,
        work_order_id: 50,
        name: 'Thay nhớt',
        status: 'PENDING',
        jobs: [],
        inspections: [],
        quotation_lines: [],
      });
      (prisma.quotation.findFirst as any).mockResolvedValueOnce({ id: 77 });

      const blockedRes = await request(app)
        .delete('/api/work-orders/50/services/202')
        .set('Authorization', `Bearer ${saToken}`);
      expect(blockedRes.status).toBe(422);
      expect(blockedRes.body.message).toContain('Không thể xóa dịch vụ');
    });

    it("[AT-API-115][UC-32] WO-SVC-DEL-API-02: Chặn CUSTOMER và DESK STAFF xóa hạng mục dịch vụ -> 403", async () => {
      (prisma.user.findUnique as any).mockResolvedValueOnce({
        id: 88,
        is_active: true,
        roles: [{ role: { name: 'CUSTOMER' } }],
      });
      const custRes = await request(app)
        .delete('/api/work-orders/50/services/201')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(custRes.status).toBe(403);

      const deskToken = generateToken({
        id: 15,
        email: 'desk@carservice.vn',
        fullName: 'Lễ Tân',
        roles: ['DESK STAFF'],
      });
      (prisma.user.findUnique as any).mockResolvedValueOnce({
        id: 15,
        is_active: true,
        roles: [{ role: { name: 'DESK STAFF' } }],
      });
      const deskRes = await request(app)
        .delete('/api/work-orders/50/services/201')
        .set('Authorization', `Bearer ${deskToken}`);
      expect(deskRes.status).toBe(403);
    });

    it("[AT-API-116][UC-35] JOB-LAB-API-01: Tạo và cập nhật công việc + nhân công trọn gói (201/200 hợp lệ, 400 khi số <= 0 hoặc đã duyệt báo giá)", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      // Valid POST /api/work-orders/50/jobs -> 201
      (prisma.workOrder.findUnique as any).mockResolvedValueOnce({ id: 50, wo_number: 'WO-50', status: 'IN_PLANNING', services: [] });
      (prisma.quotation.findFirst as any).mockResolvedValueOnce(null);
      (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
        cb({
          woService: { findFirst: vi.fn().mockResolvedValue({ id: 10, work_order_id: 50 }), findMany: vi.fn().mockResolvedValue([{ status: 'PENDING' }]), update: vi.fn() },
          jobType: { findFirst: vi.fn().mockResolvedValue({ id: 1 }) },
          job: {
            create: vi.fn().mockResolvedValue({ id: 90, name: 'Cân chỉnh góc lái' }),
            findUnique: vi.fn().mockResolvedValue({ id: 90, name: 'Cân chỉnh góc lái', labours: [{ estimated_hours: 2, price: 450000 }] }),
            findMany: vi.fn().mockResolvedValue([{ status: 'PLANNED' }]),
          },
          jobLabour: { create: vi.fn().mockResolvedValue({ id: 1 }) },
        })
      );

      const createRes = await request(app)
        .post('/api/work-orders/50/jobs')
        .set('Authorization', `Bearer ${saToken}`)
        .send({
          wo_service_id: 10,
          name: 'Cân chỉnh góc lái',
          labours: [{ estimated_hours: 2, price: 450000 }],
        });
      expect(createRes.status).toBe(201);
      expect(createRes.body.data.job.id).toBe(90);

      // Invalid price <= 0 -> 400
      (prisma.job.findUnique as any).mockResolvedValueOnce({
        id: 90,
        status: 'PLANNED',
        wo_service: { work_order_id: 50 },
        labours: [],
      });
      const badPatchRes = await request(app)
        .patch('/api/work-orders/50/jobs/90')
        .set('Authorization', `Bearer ${saToken}`)
        .send({ price: 0 });
      expect(badPatchRes.status).toBe(400);
      expect(badPatchRes.body.message).toContain('lớn hơn 0');

      // Approved quotation guard -> 400
      (prisma.job.findUnique as any).mockResolvedValueOnce({
        id: 90,
        status: 'PLANNED',
        wo_service: { work_order_id: 50 },
        labours: [],
      });
      (prisma.workOrder.findUnique as any).mockResolvedValueOnce({ id: 50, status: 'APPROVED' });
      (prisma.quotation.findFirst as any).mockResolvedValueOnce({ id: 88 });
      const lockedRes = await request(app)
        .patch('/api/work-orders/50/jobs/90')
        .set('Authorization', `Bearer ${saToken}`)
        .send({ estimated_hours: 3, price: 500000 });
      expect(lockedRes.status).toBe(400);
      expect(lockedRes.body.message).toContain('báo giá đã được phê duyệt');
    });
  });

  describe('POST /api/work-orders/:id/services (UC-31) & GET /api/work-orders/my-history (UC-80)', () => {
    it("[AT-API-117][UC-31] WO-SVC-ADD-API-01: Thêm dịch vụ vào Work Order thành công (copy pricing_type & warranty_months) và chặn trùng 409 (UC-31)", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });

      (prisma.workOrder.findUnique as any).mockResolvedValueOnce({ id: 50, status: 'IN_PLANNING' });
      (prisma.service.findUnique as any).mockResolvedValueOnce({
        id: 9,
        name: 'Bảo dưỡng phanh toàn diện',
        pricing_type: 'VEHICLE_SIZE',
        is_active: true,
        warranty_months: 6,
      });
      (prisma.woService.findFirst as any).mockResolvedValueOnce(null);
      (prisma.woService.aggregate as any).mockResolvedValueOnce({ _max: { sort_order: 2 } });
      (prisma.woService.create as any).mockResolvedValueOnce({
        id: 301,
        work_order_id: 50,
        service_id: 9,
        name: 'Bảo dưỡng phanh toàn diện',
        pricing_type: 'VEHICLE_SIZE',
        status: 'PENDING',
        sort_order: 3,
        warranty_months: 6,
        service: {
          id: 9,
          name: 'Bảo dưỡng phanh toàn diện',
          category_id: 1,
          pricing_type: 'VEHICLE_SIZE',
          fixed_price: null,
          category: { id: 1, name: 'Hệ thống phanh' },
        },
      });

      const okRes = await request(app)
        .post('/api/work-orders/50/services')
        .set('Authorization', `Bearer ${saToken}`)
        .send({ serviceId: 9 });

      expect(okRes.status).toBe(201);
      expect(okRes.body.data.pricing_type).toBe('VEHICLE_SIZE');
      expect(okRes.body.data.warranty_months).toBe(6);

      // Duplicate service check
      (prisma.workOrder.findUnique as any).mockResolvedValueOnce({ id: 50, status: 'IN_PLANNING' });
      (prisma.service.findUnique as any).mockResolvedValueOnce({
        id: 9,
        name: 'Bảo dưỡng phanh toàn diện',
        pricing_type: 'VEHICLE_SIZE',
        is_active: true,
      });
      (prisma.woService.findFirst as any).mockResolvedValueOnce({ id: 301 });

      const dupRes = await request(app)
        .post('/api/work-orders/50/services')
        .set('Authorization', `Bearer ${saToken}`)
        .send({ serviceId: 9 });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.message).toContain('đã có trong phiếu công việc');
    });

    it("[AT-API-118][UC-80] WO-HIST-API-01: GET /api/work-orders/my-history trả lịch sử cho CUSTOMER (200) và chặn SA (403) (UC-80)", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 33,
        is_active: true,
        roles: [{ role: { name: 'SA' } }],
      });
      const saRes = await request(app)
        .get('/api/work-orders/my-history')
        .set('Authorization', `Bearer ${saToken}`);
      expect(saRes.status).toBe(403);

      (prisma.user.findUnique as any).mockResolvedValue({
        id: 88,
        is_active: true,
        roles: [{ role: { name: 'CUSTOMER' } }],
      });
      (prisma.workOrder.findMany as any).mockResolvedValueOnce([
        {
          id: 50,
          wo_number: 'WO-2026-050',
          status: 'RELEASED',
          updated_at: new Date(),
          closed_at: null,
          vehicle: { id: 5, license_plate: '51G-12345', make: 'Toyota', model: 'Vios', year: 2022, color: 'Đỏ' },
          advisor: { id: 33, full_name: 'Hoàng Cố Vấn' },
          check_in: { mileage: 45000, complaint: '{"tags":["Bảo dưỡng"],"notes":"Kiểm tra phanh"}' },
          release: { released_at: new Date(), release_notes: '{"returnMileage":45010}' },
          services: [{ id: 1, name: 'Bảo dưỡng phanh', status: 'COMPLETED' }],
          invoices: [{ id: 9, invoice_number: 'INV-202612-009', status: 'PAID', total_amount: 1200000 }],
        },
      ]);
      (prisma.workOrder.count as any).mockResolvedValueOnce(1);

      const custRes = await request(app)
        .get('/api/work-orders/my-history?vehicleId=5')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(custRes.status).toBe(200);
      expect(custRes.body.data.items).toHaveLength(1);
      expect(custRes.body.data.items[0].woNumber ?? custRes.body.data.items[0].wo_number).toBe('WO-2026-050');
    });
  });
});

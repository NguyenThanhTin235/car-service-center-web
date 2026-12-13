import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import prisma from '../../../src/utils/prisma';

vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: { recordSafe: vi.fn().mockResolvedValue(undefined) },
}));

vi.mock('../../../src/middlewares/maintenance.middleware', () => ({
  maintenanceGuard: (_req: any, _res: any, next: any) => next(),
}));

// Mock from tests/integration/service-api.spec.ts
vi.mock('../../../src/middlewares/auth.middleware', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/middlewares/auth.middleware')>();
  return {
    ...actual,
    authenticate: (req: any, _res: any, next: any) => {
      req.user = { id: 1, email: 'admin@autocare.vn', fullName: 'Admin', roles: ['ADMIN'] };
      next();
    },
  };
});

// ============================================================================
// Merged from: tests/integration/service-api.spec.ts
// ============================================================================
describe('Integration API - Services (/api/services) (TICKET-ADM-05)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-SRV-API-01: GET /api/services/categories & GET /api/services', () => {
    it("[AT-API-044][UC-64] GET /api/services/categories trả 200 với danh sách danh mục active", async () => {
      vi.spyOn(prisma.serviceCategory, 'findMany').mockResolvedValue([
        { id: 1, name: 'Bảo dưỡng', is_active: true, sort_order: 1 } as any,
      ]);

      const response = await request(app).get('/api/services/categories');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toHaveLength(1);
    });

    it("[AT-API-045][UC-64] GET /api/services trả 200 và hỗ trợ search, categoryId, limit=all", async () => {
      vi.spyOn(prisma.service, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.service, 'findMany').mockResolvedValue([
        {
          id: 11,
          name: 'Thay dầu động cơ',
          description: 'Dầu tổng hợp 5W-30',
          pricing_type: 'FIXED',
          fixed_price: 650000,
          is_active: true,
          category: { id: 1, name: 'Bảo dưỡng' },
          size_prices: [],
          created_at: new Date('2026-01-01T00:00:00Z'),
        } as any,
      ]);

      const response = await request(app).get('/api/services?search=Thay&categoryId=1&limit=all');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data[0]).toMatchObject({
        id: 11,
        name: 'Thay dầu động cơ',
        pricingType: 'FIXED',
        fixedPrice: 650000,
      });
      expect(response.body.pagination.totalPages).toBe(1);
    });

    it("[AT-API-046][UC-64,UC-68] trả 500 khi DB lỗi", async () => {
      vi.spyOn(prisma.service, 'count').mockRejectedValue(new Error('Database error'));

      const response = await request(app).get('/api/services');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Database error',
      });
    });
  });

  describe('ADM-SRV-API-02: POST /api/services', () => {
    it("[AT-API-047][UC-63] trả 201 cho FIXED, VEHICLE_SIZE và LABOUR_PARTS khi hợp lệ", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({ id: 1 } as any);
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback({
          service: {
            create: vi.fn().mockResolvedValue({ id: 21 }),
            findUnique: vi.fn().mockResolvedValue({
              id: 21,
              name: 'Cân chỉnh thước lái',
              pricing_type: 'FIXED',
              fixed_price: 450000,
              category: { id: 1, name: 'Bảo dưỡng' },
              size_prices: [],
            }),
          },
          vehicleSizePrice: { createMany: vi.fn().mockResolvedValue({ count: 2 }) },
        });
      });

      const resFixed = await request(app).post('/api/services').send({
        categoryId: 1,
        name: 'Cân chỉnh thước lái',
        pricingType: 'FIXED',
        fixedPrice: 450000,
      });
      expect(resFixed.status).toBe(201);
      expect(resFixed.body.status).toBe('success');

      const resSize = await request(app)
        .post('/api/services')
        .send({
          categoryId: 1,
          name: 'Rửa xe',
          pricingType: 'VEHICLE_SIZE',
          sizePrices: [
            { vehicleSize: 'SMALL', price: 80000 },
            { vehicleSize: 'SUV', price: 120000 },
          ],
        });
      expect(resSize.status).toBe(201);

      const resLabour = await request(app).post('/api/services').send({
        categoryId: 1,
        name: 'Đại tu máy',
        pricingType: 'LABOUR_PARTS',
      });
      expect(resLabour.status).toBe(201);
    });

    it("[AT-API-048][UC-63] trả 400 khi categoryId không tồn tại, giá < 1000, giá lẻ hoặc sizePrices rỗng", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValueOnce(null);
      const resNoCat = await request(app).post('/api/services').send({
        categoryId: 999,
        name: 'Test',
        pricingType: 'FIXED',
        fixedPrice: 100000,
      });
      expect(resNoCat.status).toBe(400);
      expect(resNoCat.body.message).toBe('Không tìm thấy danh mục cha.');

      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({ id: 1 } as any);

      const resMinPrice = await request(app).post('/api/services').send({
        categoryId: 1,
        name: 'Test',
        pricingType: 'FIXED',
        fixedPrice: 500,
      });
      expect(resMinPrice.status).toBe(400);

      const resOddPrice = await request(app).post('/api/services').send({
        categoryId: 1,
        name: 'Test',
        pricingType: 'FIXED',
        fixedPrice: 12500,
      });
      expect(resOddPrice.status).toBe(400);

      const resEmptySizes = await request(app).post('/api/services').send({
        categoryId: 1,
        name: 'Test',
        pricingType: 'VEHICLE_SIZE',
        sizePrices: [],
      });
      expect(resEmptySizes.status).toBe(400);
    });
  });

  describe('ADM-SRV-API-03: PUT /api/services/:id', () => {
    it("[AT-API-049][UC-65] trả 200 khi cập nhật hợp lệ", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue({ id: 5 } as any);
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback({
          service: {
            update: vi.fn().mockResolvedValue({ id: 5 }),
            findUnique: vi.fn().mockResolvedValue({
              id: 5,
              name: 'Thay má phanh trước',
              pricing_type: 'FIXED',
              fixed_price: 800000,
              category: { id: 1, name: 'Phanh' },
              size_prices: [],
            }),
          },
          vehicleSizePrice: { deleteMany: vi.fn(), createMany: vi.fn() },
        });
      });

      const response = await request(app).put('/api/services/5').send({
        name: 'Thay má phanh trước',
        pricingType: 'FIXED',
        fixedPrice: 800000,
      });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.message).toBe('Cập nhật danh mục dịch vụ thành công');
    });

    it("[AT-API-050][UC-65] trả 400 khi sai rule giá", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue({ id: 5 } as any);

      const response = await request(app).put('/api/services/5').send({
        pricingType: 'FIXED',
        fixedPrice: 1550,
      });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it("[AT-API-051][UC-65] trả 404 khi không tìm thấy dịch vụ", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(null);

      const response = await request(app).put('/api/services/9999').send({
        name: 'Không tồn tại',
      });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy danh mục dịch vụ.',
      });
    });
  });

  describe('ADM-SRV-API-04: PATCH /api/services/:id/toggle', () => {
    it("[AT-API-052][UC-65] trả 200 khi đổi trạng thái is_active", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue({
        id: 10,
        is_active: true,
      } as any);
      vi.spyOn(prisma.service, 'update').mockResolvedValue({
        id: 10,
        is_active: false,
      } as any);

      const response = await request(app).patch('/api/services/10/toggle');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: 'success',
        message: 'Vô hiệu hóa thành công',
        data: { isActive: false },
      });
    });

    it("[AT-API-053][UC-65] trả 404 khi không tìm thấy dịch vụ", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(null);

      const response = await request(app).patch('/api/services/9999/toggle');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy danh mục dịch vụ.',
      });
    });
  });
});

// ============================================================================
// Merged from: tests/integration/service-delete-api.spec.ts
// ============================================================================
describe('Integration API - Delete Service Endpoint (DELETE /api/services/:id)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng', () => {
    it("[AT-API-054][UC-66] Trả về từ chối xóa vĩnh viễn và giải thích đồng thời chuyển trạng thái sang Ngừng cung cấp", async () => {
      const mockExisting = {
        id: 5,
        name: 'Bảo dưỡng định kỳ 10.000 km',
        is_active: true,
        _count: {
          wo_services: 1,
          appt_services: 0,
          intake_services: 0,
        },
      };

      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockExisting as any);
      vi.spyOn(prisma.service, 'update').mockResolvedValue({
        id: 5,
        is_active: false,
      } as any);

      const response = await request(app).delete('/api/services/5');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.deleted).toBe(false);
      expect(response.body.isDeactivated).toBe(true);
      expect(response.body.message).toBe(
        'Không thể xóa dịch vụ này vì đã có lịch sử sửa chữa của khách hàng tham chiếu. Hệ thống sẽ chuyển dịch vụ sang trạng thái Ngừng cung cấp để bảo toàn lịch sử.'
      );
    });
  });

  describe('Trường hợp 2: Xóa vĩnh viễn dịch vụ vừa tạo nhầm chưa từng phát sinh bất kỳ giao dịch nào', () => {
    it("[AT-API-055][UC-66] Xóa hoàn toàn và thông báo \"Đã xóa dịch vụ thành công\"", async () => {
      const mockExisting = {
        id: 88,
        name: 'Dịch vụ tạo nhầm',
        is_active: true,
        _count: {
          wo_services: 0,
          appt_services: 0,
          intake_services: 0,
        },
      };

      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockExisting as any);

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          vehicleSizePrice: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
          jobTemplate: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
          inspectionTemplate: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
          service: { delete: vi.fn().mockResolvedValue({ id: 88 }) },
        };
        return callback(txMock);
      });

      const response = await request(app).delete('/api/services/88');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.deleted).toBe(true);
      expect(response.body.isDeactivated).toBe(false);
      expect(response.body.message).toBe('Đã xóa dịch vụ thành công');
      expect(response.body.data).toEqual({ id: 88 });
    });
  });

  describe('Trường hợp không tìm thấy dịch vụ', () => {
    it("[AT-API-056][UC-66] Trả về mã 404 khi không tìm thấy id", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(null);

      const response = await request(app).delete('/api/services/99999');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Không tìm thấy danh mục dịch vụ.');
    });
  });
});

// ============================================================================
// Merged from: tests/integration/service-category-api.spec.ts
// ============================================================================
describe('Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-CAT-API-01: GET /api/service-categories', () => {
    it("[AT-API-057][UC-68] trả 200 kèm danh sách đã map templatesCount và pagination", async () => {
      vi.spyOn(prisma.serviceCategory, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.serviceCategory, 'findMany').mockResolvedValue([
        {
          id: 1,
          name: 'Bảo dưỡng định kỳ',
          description: 'Thay nhớt, lọc gió',
          is_active: true,
          sort_order: 1,
          _count: { services: 4 },
        } as any,
      ]);

      const response = await request(app).get('/api/service-categories?search=Bảo&page=1&limit=10');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toEqual([
        {
          id: 1,
          name: 'Bảo dưỡng định kỳ',
          description: 'Thay nhớt, lọc gió',
          isActive: true,
          sortOrder: 1,
          templatesCount: 4,
        },
      ]);
      expect(response.body.pagination).toEqual({
        totalRecords: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
      });
    });

    it("[AT-API-058][UC-64,UC-68] trả 500 khi DB lỗi", async () => {
      vi.spyOn(prisma.serviceCategory, 'count').mockRejectedValue(new Error('DB connection lost'));

      const response = await request(app).get('/api/service-categories');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        status: 'error',
        message: 'DB connection lost',
      });
    });
  });

  describe('ADM-CAT-API-02: POST /api/service-categories', () => {
    it("[AT-API-059][UC-67] trả 201 khi tạo nhóm dịch vụ thành công", async () => {
      vi.spyOn(prisma.serviceCategory, 'count').mockResolvedValue(3);
      vi.spyOn(prisma.serviceCategory, 'create').mockResolvedValue({
        id: 4,
        name: 'Chăm sóc xe',
        description: 'Rửa xe, phủ ceramic',
        is_active: true,
        sort_order: 4,
      } as any);

      const response = await request(app)
        .post('/api/service-categories')
        .send({ name: 'Chăm sóc xe', description: 'Rửa xe, phủ ceramic' });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.message).toBe('Tạo nhóm dịch vụ thành công');
      expect(response.body.data).toMatchObject({
        id: 4,
        name: 'Chăm sóc xe',
        sort_order: 4,
      });
    });

    it("[AT-API-060][UC-67] trả 400 khi tạo thất bại", async () => {
      vi.spyOn(prisma.serviceCategory, 'count').mockRejectedValue(new Error('Invalid category payload'));

      const response = await request(app).post('/api/service-categories').send({});

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Invalid category payload',
      });
    });
  });

  describe('ADM-CAT-API-03: PUT /api/service-categories/:id', () => {
    it("[AT-API-061][UC-69,UC-73,UC-77] trả 200 khi cập nhật thành công", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({
        id: 2,
        name: 'Cũ',
        is_active: true,
      } as any);
      vi.spyOn(prisma.serviceCategory, 'update').mockResolvedValue({
        id: 2,
        name: 'Mới',
        description: 'Đã cập nhật',
        is_active: false,
      } as any);

      const response = await request(app)
        .put('/api/service-categories/2')
        .send({ name: 'Mới', description: 'Đã cập nhật', isActive: false });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.message).toBe('Cập nhật nhóm dịch vụ thành công');
      expect(response.body.data.name).toBe('Mới');
    });

    it("[AT-API-062][UC-69,UC-70] trả 404 khi không tìm thấy nhóm dịch vụ", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue(null);

      const response = await request(app)
        .put('/api/service-categories/999')
        .send({ name: 'Không tồn tại' });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy nhóm dịch vụ.',
      });
    });
  });

  describe('ADM-CAT-API-04: DELETE /api/service-categories/:id', () => {
    it("[AT-API-063][UC-70] trả 200 với { deleted: false, isDeactivated: true } khi _count.services > 0", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({
        id: 5,
        name: 'Bảo dưỡng',
        is_active: true,
        _count: { services: 3 },
      } as any);
      vi.spyOn(prisma.serviceCategory, 'update').mockResolvedValue({
        id: 5,
        is_active: false,
      } as any);

      const response = await request(app).delete('/api/service-categories/5');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.deleted).toBe(false);
      expect(response.body.data.isDeactivated).toBe(true);
    });

    it("[AT-API-064][UC-70] trả 200 với { deleted: true } khi _count.services === 0", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({
        id: 8,
        name: 'Nhóm trống',
        is_active: true,
        _count: { services: 0 },
      } as any);
      vi.spyOn(prisma.serviceCategory, 'delete').mockResolvedValue({ id: 8 } as any);

      const response = await request(app).delete('/api/service-categories/8');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.deleted).toBe(true);
    });

    it("[AT-API-065][UC-69,UC-70] trả 404 khi không tìm thấy nhóm dịch vụ", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue(null);

      const response = await request(app).delete('/api/service-categories/9999');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy nhóm dịch vụ.',
      });
    });
  });
});

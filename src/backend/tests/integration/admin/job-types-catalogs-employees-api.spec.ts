import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import prisma from '../../../src/utils/prisma';
import { EmployeePosition, JobStatus, WorkOrderStatus } from '@prisma/client';

vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: {
    record: vi.fn().mockResolvedValue(undefined),
    recordSafe: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../../../src/middlewares/maintenance.middleware', () => ({
  maintenanceGuard: (_req: any, _res: any, next: any) => next(),
}));

// Mock from tests/integration/job-type-api.spec.ts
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
// Merged from: tests/integration/job-type-api.spec.ts
// ============================================================================
describe('Integration API - Job Types (/api/job-types)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-JOBT-API-01: GET /api/job-types', () => {
    it("[AT-API-001][UC-72] trả 200 kèm danh sách và phân trang khi hỗ trợ search, page, limit, isActive", async () => {
      const countSpy = vi.spyOn(prisma.jobType, 'count').mockResolvedValue(2);
      const findManySpy = vi.spyOn(prisma.jobType, 'findMany').mockResolvedValue([
        { id: 1, name: 'Thay dầu động cơ', description: 'Định kỳ', is_active: true } as any,
        { id: 2, name: 'Thay dầu hộp số', description: 'Tự động', is_active: true } as any,
      ]);

      const res = await request(app).get(
        '/api/job-types?search=Thay%20d%E1%BA%A7u&page=1&limit=10&isActive=true'
      );

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data[0]).toEqual({
        id: 1,
        name: 'Thay dầu động cơ',
        description: 'Định kỳ',
        isActive: true,
      });
      expect(res.body.pagination).toEqual({
        totalRecords: 2,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
      });
      expect(countSpy).toHaveBeenCalledWith({
        where: { name: { contains: 'Thay dầu' }, is_active: true },
      });
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { name: { contains: 'Thay dầu' }, is_active: true },
          skip: 0,
          take: 10,
        })
      );
    });

    it("[AT-API-002][UC-72] hỗ trợ all=true bỏ qua phân trang", async () => {
      vi.spyOn(prisma.jobType, 'count').mockResolvedValue(1);
      const findManySpy = vi.spyOn(prisma.jobType, 'findMany').mockResolvedValue([
        { id: 1, name: 'Kiểm tra gầm', description: null, is_active: true } as any,
      ]);

      const res = await request(app).get('/api/job-types?all=true');

      expect(res.status).toBe(200);
      expect(res.body.pagination.totalPages).toBe(1);
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({ skip: undefined, take: undefined })
      );
    });

    it("[AT-API-003][UC-72,UC-76] trả 500 khi DB gặp lỗi", async () => {
      vi.spyOn(prisma.jobType, 'count').mockRejectedValue(new Error('DB connection lost'));

      const res = await request(app).get('/api/job-types');

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ status: 'error', message: 'DB connection lost' });
    });
  });

  describe('ADM-JOBT-API-02: POST /api/job-types', () => {
    it("[AT-API-004][UC-71] trả 201 khi tạo loại công việc hợp lệ", async () => {
      vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue(null);
      const created = {
        id: 12,
        name: 'Rửa khoang máy',
        description: 'Vệ sinh chuyên sâu',
        is_active: true,
      };
      vi.spyOn(prisma.jobType, 'create').mockResolvedValue(created as any);

      const res = await request(app)
        .post('/api/job-types')
        .send({ name: 'Rửa khoang máy', description: 'Vệ sinh chuyên sâu' });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Tạo loại công việc thành công',
        data: created,
      });
    });

    it("[AT-API-005][UC-71] trả 400 khi tên loại công việc đã tồn tại", async () => {
      vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue({ id: 1, name: 'Rửa khoang máy' } as any);

      const res = await request(app)
        .post('/api/job-types')
        .send({ name: 'Rửa khoang máy' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Tên loại công việc đã tồn tại.',
      });
    });
  });

  describe('ADM-JOBT-API-03: PUT /api/job-types/:id', () => {
    it("[AT-API-006][UC-69,UC-73,UC-77] trả 200 khi cập nhật thành công", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 5,
        name: 'Bảo dưỡng phanh',
        description: 'Cũ',
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue(null);
      const updated = {
        id: 5,
        name: 'Bảo dưỡng phanh đĩa',
        description: 'Mới',
        is_active: true,
      };
      vi.spyOn(prisma.jobType, 'update').mockResolvedValue(updated as any);

      const res = await request(app)
        .put('/api/job-types/5')
        .send({ name: 'Bảo dưỡng phanh đĩa', description: 'Mới' });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Cập nhật loại công việc thành công',
        data: updated,
      });
    });

    it("[AT-API-007][UC-73] trả 400 khi đổi sang tên bị trùng", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 5,
        name: 'Bảo dưỡng phanh',
      } as any);
      vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue({
        id: 1,
        name: 'Thay dầu động cơ',
      } as any);

      const res = await request(app)
        .put('/api/job-types/5')
        .send({ name: 'Thay dầu động cơ' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Tên loại công việc đã tồn tại.',
      });
    });

    it("[AT-API-008][UC-73,UC-74,UC-77,UC-78] trả 404 khi không tìm thấy ID", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(null);

      const res = await request(app)
        .put('/api/job-types/999')
        .send({ name: 'Không tồn tại' });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy loại công việc.',
      });
    });
  });

  describe('ADM-JOBT-API-04: PATCH /api/job-types/:id/toggle', () => {
    it("[AT-API-009][UC-73] trả 200 khi toggle trạng thái thành công", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 3,
        name: 'Điện thân xe',
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobType, 'update').mockResolvedValue({
        id: 3,
        is_active: false,
      } as any);

      const res = await request(app).patch('/api/job-types/3/toggle');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Vô hiệu hóa thành công',
        data: { isActive: false },
      });
    });

    it("[AT-API-010][UC-73,UC-74,UC-77,UC-78] trả 404 khi không tìm thấy ID", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(null);

      const res = await request(app).patch('/api/job-types/999/toggle');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy loại công việc.',
      });
    });
  });

  describe('ADM-JOBT-API-05: DELETE /api/job-types/:id', () => {
    it("[AT-API-011][UC-74] trả 200 khi totalRefs === 0", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 7,
        name: 'Hạng mục nháp',
      } as any);
      vi.spyOn(prisma.jobTemplate, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.job, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.jobLabour, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.jobType, 'delete').mockResolvedValue({ id: 7 } as any);

      const res = await request(app).delete('/api/job-types/7');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Xóa loại công việc thành công',
      });
    });

    it("[AT-API-012][UC-74] trả 400 khi đang được tham chiếu", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 3,
        name: 'Sửa chữa động cơ',
      } as any);
      vi.spyOn(prisma.jobTemplate, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.job, 'count').mockResolvedValue(2);
      vi.spyOn(prisma.jobLabour, 'count').mockResolvedValue(0);

      const res = await request(app).delete('/api/job-types/3');

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toContain('Không thể xóa loại công việc "Sửa chữa động cơ"');
    });

    it("[AT-API-013][UC-73,UC-74,UC-77,UC-78] trả 404 khi không tìm thấy ID", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(null);

      const res = await request(app).delete('/api/job-types/999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy loại công việc.',
      });
    });
  });
});

// ============================================================================
// Merged from: tests/integration/system-catalog-api.spec.ts
// ============================================================================
describe('Integration API - System Catalogs (/api/system-catalogs & /api/catalogs)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs', () => {
    it("[AT-API-014][UC-76] GET /api/system-catalogs trả 200 kèm typeCounts và phân trang", async () => {
      vi.spyOn(prisma.systemCatalog, 'findMany')
        .mockResolvedValueOnce([
          {
            id: 1,
            catalog_type: 'UOM',
            name: 'Cái',
            description: 'Đơn vị cái',
            is_active: true,
            sort_order: 1,
          } as any,
        ])
        .mockResolvedValueOnce([
          { catalog_type: 'UOM', name: 'Cái' },
          { catalog_type: 'UOM', name: 'Bộ' },
          { catalog_type: 'UOM', name: 'Lít' },
          { catalog_type: 'UOM', name: 'Chiếc' },
          { catalog_type: 'CANCEL_REASON', name: 'Khách đổi lịch' },
          { catalog_type: 'CANCEL_REASON', name: 'Hết phụ tùng' },
          { catalog_type: 'TERMS', name: '__INTERNAL_FLAG' },
        ] as any);

      const res = await request(app).get('/api/system-catalogs?catalogType=UOM&page=1&limit=10');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data).toEqual([
        {
          id: 1,
          catalogType: 'UOM',
          name: 'Cái',
          description: 'Đơn vị cái',
          isActive: true,
          sortOrder: 1,
        },
      ]);
      expect(res.body.typeCounts).toEqual({
        UOM: 4,
        CANCEL_REASON: 2,
        ADJUST_REASON: 0,
        TERMS: 0,
        BRAND: 0,
      });
    });

    it("[AT-API-015][UC-76] alias GET /api/catalogs cũng trả 200 kèm typeCounts", async () => {
      vi.spyOn(prisma.systemCatalog, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.systemCatalog, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.systemCatalog, 'groupBy').mockResolvedValue([] as any);

      const res = await request(app).get('/api/catalogs');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.typeCounts).toEqual({
        UOM: 0,
        CANCEL_REASON: 0,
        ADJUST_REASON: 0,
        TERMS: 0,
        BRAND: 0,
      });
    });

    it("[AT-API-016][UC-72,UC-76] trả 500 khi DB gặp lỗi", async () => {
      vi.spyOn(prisma.systemCatalog, 'findMany').mockRejectedValue(new Error('Database error'));

      const res = await request(app).get('/api/system-catalogs');

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ status: 'error', message: 'Database error' });
    });
  });

  describe('ADM-SYSCAT-API-02: POST /api/system-catalogs & /api/catalogs', () => {
    it("[AT-API-017][UC-75] POST /api/system-catalogs trả 201 khi tạo hợp lệ", async () => {
      vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);
      const created = {
        id: 21,
        catalog_type: 'CANCEL_REASON',
        name: 'Khách đổi lịch',
        description: 'Hủy trước giờ hẹn',
        sort_order: 1,
        is_active: true,
      };
      vi.spyOn(prisma.systemCatalog, 'create').mockResolvedValue(created as any);

      const res = await request(app).post('/api/system-catalogs').send({
        catalogType: 'CANCEL_REASON',
        name: 'Khách đổi lịch',
        description: 'Hủy trước giờ hẹn',
        sortOrder: 1,
      });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Tạo danh mục chung thành công',
        data: created,
      });
    });

    it("[AT-API-018][UC-75] POST /api/catalogs trả 400 khi trùng (catalog_type, name)", async () => {
      vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue({
        id: 1,
        catalog_type: 'UOM',
        name: 'Lít',
      } as any);

      const res = await request(app).post('/api/catalogs').send({
        catalogType: 'UOM',
        name: 'Lít',
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Tên danh mục đã tồn tại trong nhóm này.',
      });
    });
  });

  describe('ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id', () => {
    it("[AT-API-019][UC-69,UC-73,UC-77] trả 200 khi cập nhật thành công", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 5,
        catalog_type: 'ADJUST_REASON',
        name: 'Hao hụt kho',
      } as any);
      vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);
      const updated = {
        id: 5,
        catalog_type: 'ADJUST_REASON',
        name: 'Kiểm kê định kỳ',
        description: 'Điều chỉnh sau kiểm kê',
        is_active: true,
        sort_order: 2,
      };
      vi.spyOn(prisma.systemCatalog, 'update').mockResolvedValue(updated as any);

      const res = await request(app).put('/api/system-catalogs/5').send({
        name: 'Kiểm kê định kỳ',
        description: 'Điều chỉnh sau kiểm kê',
        sortOrder: 2,
      });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Cập nhật danh mục chung thành công',
        data: updated,
      });
    });

    it("[AT-API-020][UC-77] trả 400 khi trùng tên trong cùng catalog_type", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 5,
        catalog_type: 'UOM',
        name: 'Cái',
      } as any);
      vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue({
        id: 2,
        catalog_type: 'UOM',
        name: 'Bộ',
      } as any);

      const res = await request(app).put('/api/system-catalogs/5').send({ name: 'Bộ' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Tên danh mục đã tồn tại trong nhóm này.',
      });
    });

    it("[AT-API-021][UC-73,UC-74,UC-77,UC-78] trả 404 khi không tìm thấy ID", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue(null);

      const res = await request(app).put('/api/system-catalogs/999').send({ name: 'Mới' });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy danh mục chung.',
      });
    });
  });

  describe('ADM-SYSCAT-API-04: PATCH /api/system-catalogs/:id/toggle', () => {
    it("[AT-API-022][UC-77] trả 200 khi toggle thành công", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 6,
        is_active: false,
      } as any);
      vi.spyOn(prisma.systemCatalog, 'update').mockResolvedValue({
        id: 6,
        is_active: true,
      } as any);

      const res = await request(app).patch('/api/system-catalogs/6/toggle');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Kích hoạt thành công',
        data: { isActive: true },
      });
    });

    it("[AT-API-023][UC-73,UC-74,UC-77,UC-78] trả 404 khi không tìm thấy ID", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue(null);

      const res = await request(app).patch('/api/system-catalogs/999/toggle');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy danh mục chung.',
      });
    });
  });

  describe('ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id', () => {
    it("[AT-API-024][UC-78] trả 200 khi không có tham chiếu", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 10,
        name: 'Hộp',
        _count: { part_categories: 0, brand_items: 0 },
      } as any);
      vi.spyOn(prisma.systemCatalog, 'delete').mockResolvedValue({ id: 10 } as any);

      const res = await request(app).delete('/api/system-catalogs/10');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Xóa danh mục thành công',
        data: { id: 10, name: 'Hộp' },
      });
    });

    it("[AT-API-025][UC-78] trả 400 khi còn part_categories hoặc brand_items", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 11,
        name: 'Lít',
        _count: { part_categories: 0, brand_items: 3 },
      } as any);

      const res = await request(app).delete('/api/system-catalogs/11');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message:
          'Không thể xóa danh mục này do đã phát sinh liên kết dữ liệu trong hệ thống. Bạn có thể chọn vô hiệu hóa thay thế.',
      });
    });

    it("[AT-API-026][UC-73,UC-74,UC-77,UC-78] trả 404 khi không tìm thấy ID", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue(null);

      const res = await request(app).delete('/api/system-catalogs/999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy danh mục chung.',
      });
    });
  });
});

// ============================================================================
// Merged from: tests/integration/employee-api.spec.ts
// ============================================================================
describe('Integration API - Employees (/api/employees) [TICKET-ADM-03]', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees', () => {
    it("[AT-API-027][UC-60] GET /api/employees/skills trả 200 kèm danh sách kỹ năng đang active", async () => {
      const mockSkills = [
        { id: 1, name: 'Chẩn đoán OBD-II', is_active: true },
        { id: 2, name: 'Sửa chữa động cơ', is_active: true },
      ];
      vi.spyOn(prisma.skill, 'findMany').mockResolvedValue(mockSkills as any);

      const res = await request(app).get('/api/employees/skills');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        data: mockSkills,
      });
    });

    it("[AT-API-028][UC-60] GET /api/employees trả 200 kèm danh sách nhân viên đã chuẩn hóa & phân trang", async () => {
      vi.spyOn(prisma.employee, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.employee, 'findMany').mockResolvedValue([
        {
          id: 1,
          full_name: 'Nguyễn Văn Kỹ Thuật',
          position: EmployeePosition.TECHNICIAN,
          is_active: true,
          created_at: new Date('2026-11-10T08:00:00Z'),
          user: {
            id: 10,
            email: 'tech1@autocare.vn',
            phone: '0901234567',
            is_active: true,
            roles: [{ role: { id: 4, name: 'TECHNICIAN' } }],
          },
          skills: [{ skill: { id: 1, name: 'Chẩn đoán OBD-II' } }],
        },
      ] as any);

      const res = await request(app).get('/api/employees?search=Kỹ&position=TECHNICIAN&status=active&page=1&limit=10');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toMatchObject({
        id: 1,
        fullName: 'Nguyễn Văn Kỹ Thuật',
        position: 'TECHNICIAN',
        isActive: true,
        user: { id: 10, email: 'tech1@autocare.vn', phone: '0901234567', isActive: true },
        skills: [{ id: 1, name: 'Chẩn đoán OBD-II' }],
      });
      expect(res.body.pagination).toEqual({
        totalRecords: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
      });
    });

    it("[AT-API-029][UC-60] GET /api/employees trả 500 khi DB lỗi", async () => {
      vi.spyOn(prisma.employee, 'count').mockRejectedValue(new Error('DB connection lost'));
      vi.spyOn(prisma.employee, 'findMany').mockResolvedValue([]);

      const res = await request(app).get('/api/employees');

      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        status: 'error',
        message: 'DB connection lost',
      });
    });
  });

  describe('ADM-EMP-API-02: GET /api/employees/:id', () => {
    it("[AT-API-030][UC-60] trả 200 kèm chi tiết nhân viên, user roles và skills", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({
        id: 2,
        full_name: 'Trần Cố Vấn',
        position: EmployeePosition.ADVISOR,
        is_active: true,
        created_at: new Date('2026-11-10T08:00:00Z'),
        user: {
          id: 20,
          email: 'advisor@autocare.vn',
          phone: '0902223333',
          is_active: true,
          address: 'TP.HCM',
          roles: [{ role: { id: 3, name: 'ADVISOR' } }],
        },
        skills: [],
      } as any);

      const res = await request(app).get('/api/employees/2');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data).toMatchObject({
        id: 2,
        fullName: 'Trần Cố Vấn',
        position: 'ADVISOR',
        isActive: true,
        user: {
          id: 20,
          email: 'advisor@autocare.vn',
          roles: ['ADVISOR'],
        },
      });
    });

    it("[AT-API-031][UC-60,UC-61,UC-62] trả 404 khi không tìm thấy nhân viên", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue(null);

      const res = await request(app).get('/api/employees/9999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy nhân viên.',
      });
    });
  });

  describe('ADM-EMP-API-03: POST /api/employees', () => {
    it("[AT-API-032][UC-59] trả 201 khi tạo nhân viên hợp lệ", async () => {
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({ id: 30 } as any);
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue(null);

      const createdRecord = {
        id: 15,
        full_name: 'Lê Kỹ Thuật',
        position: EmployeePosition.TECHNICIAN,
        user_id: 30,
        is_active: true,
        user: { id: 30, email: 'le@autocare.vn', phone: '0903334444' },
        skills: [{ skill: { id: 1, name: 'Chẩn đoán OBD-II' } }],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
        return cb({
          employee: {
            create: vi.fn().mockResolvedValue({ id: 15 }),
            findUnique: vi.fn().mockResolvedValue(createdRecord),
          },
          employeeSkill: {
            createMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
        });
      });

      const res = await request(app).post('/api/employees').send({
        fullName: 'Lê Kỹ Thuật',
        position: 'TECHNICIAN',
        userId: 30,
        skillIds: [1],
      });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.message).toBe('Tạo nhân viên thành công');
      expect(res.body.data.id).toBe(15);
    });

    it("[AT-API-033][UC-59] trả 400 khi userId không tồn tại", async () => {
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      const res = await request(app).post('/api/employees').send({
        fullName: 'Lê Kỹ Thuật',
        position: 'TECHNICIAN',
        userId: 999,
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy tài khoản hệ thống được chỉ định.',
      });
    });

    it("[AT-API-034][UC-59] trả 400 khi userId đã gắn cho nhân viên khác", async () => {
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue({ id: 30 } as any);
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({ id: 8, user_id: 30 } as any);

      const res = await request(app).post('/api/employees').send({
        fullName: 'Lê Kỹ Thuật',
        position: 'TECHNICIAN',
        userId: 30,
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Tài khoản này đã được liên kết với nhân viên khác.',
      });
    });
  });

  describe('ADM-EMP-API-04: PUT /api/employees/:id', () => {
    it("[AT-API-035][UC-61] trả 200 khi cập nhật nhân viên thành công", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({
        id: 15,
        full_name: 'Lê Kỹ Thuật',
        position: EmployeePosition.TECHNICIAN,
        user_id: 30,
        is_active: true,
      } as any);

      const updatedRecord = {
        id: 15,
        full_name: 'Lê Kỹ Thuật Cao Cấp',
        position: EmployeePosition.QC_STAFF,
        user: { id: 30, email: 'le@autocare.vn', phone: '0903334444' },
        skills: [{ skill: { id: 2, name: 'Sửa chữa động cơ' } }],
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
        return cb({
          employee: {
            update: vi.fn().mockResolvedValue({ id: 15 }),
            findUnique: vi.fn().mockResolvedValue(updatedRecord),
          },
          employeeSkill: {
            deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
            createMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
        });
      });

      const res = await request(app).put('/api/employees/15').send({
        fullName: 'Lê Kỹ Thuật Cao Cấp',
        position: 'QC_STAFF',
        skillIds: [2],
      });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.message).toBe('Cập nhật nhân viên thành công');
      expect(res.body.data.full_name).toBe('Lê Kỹ Thuật Cao Cấp');
    });

    it("[AT-API-036][UC-61] trả 400 khi cố tắt isActive: false nhưng còn việc/phiếu mở", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({
        id: 15,
        user_id: 30,
        position: EmployeePosition.TECHNICIAN,
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobLabour, 'findMany').mockResolvedValue([
        {
          job: {
            id: 1,
            name: 'Thay dầu máy',
            status: JobStatus.IN_PROGRESS,
            wo_service: { work_order: { id: 10, wo_number: 'WO-202611-010', status: WorkOrderStatus.IN_PROGRESS } },
          },
        },
      ] as any);

      const res = await request(app).put('/api/employees/15').send({ isActive: false });

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toContain('đang được phân công 1 công việc chưa hoàn thành');
    });

    it("[AT-API-037][UC-60,UC-61,UC-62] trả 404 khi không tìm thấy nhân viên", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue(null);

      const res = await request(app).put('/api/employees/9999').send({ fullName: 'Test' });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy nhân viên.',
      });
    });
  });

  describe('ADM-EMP-API-05: DELETE /api/employees/:id', () => {
    it("[AT-API-038][UC-62] trả 204 empty body khi vô hiệu hóa hợp lệ", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({
        id: 15,
        user_id: 30,
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobLabour, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.workOrder, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.employee, 'update').mockResolvedValue({ id: 15, is_active: false } as any);

      const res = await request(app).delete('/api/employees/15');

      expect(res.status).toBe(204);
      expect(res.text).toBe('');
    });

    it("[AT-API-039][UC-62] trả 400 khi nhân viên còn việc mở hoặc đã ở trạng thái ngừng hoạt động", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValueOnce({
        id: 15,
        user_id: 30,
        is_active: false,
      } as any);

      const resAlreadyInactive = await request(app).delete('/api/employees/15');
      expect(resAlreadyInactive.status).toBe(400);
      expect(resAlreadyInactive.body).toEqual({
        status: 'error',
        message: 'Nhân viên đã ở trạng thái ngừng hoạt động trước đó.',
      });

      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValueOnce({
        id: 16,
        user_id: 31,
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobLabour, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.workOrder, 'findMany').mockResolvedValue([
        { id: 50, wo_number: 'WO-202611-050', status: WorkOrderStatus.IN_PROGRESS },
      ] as any);

      const resAdvisorBusy = await request(app).delete('/api/employees/16');
      expect(resAdvisorBusy.status).toBe(400);
      expect(resAdvisorBusy.body.message).toContain('Cố vấn đang trực tiếp phụ trách 1 lệnh sửa chữa chưa đóng');
    });

    it("[AT-API-040][UC-60,UC-61,UC-62] trả 404 khi không tìm thấy nhân viên", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue(null);

      const res = await request(app).delete('/api/employees/9999');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy nhân viên.',
      });
    });
  });

  describe('ADM-EMP-API-06: PATCH /api/employees/:id/reactivate', () => {
    it("[AT-API-041][UC-62] trả 200 khi khôi phục nhân viên thành công", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({ id: 15, is_active: false } as any);
      vi.spyOn(prisma.employee, 'update').mockResolvedValue({ id: 15, is_active: true } as any);

      const res = await request(app).patch('/api/employees/15/reactivate');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'success',
        message: 'Khôi phục nhân viên thành công',
      });
    });

    it("[AT-API-042][UC-62] trả 400 nếu nhân viên đang hoạt động", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue({ id: 15, is_active: true } as any);

      const res = await request(app).patch('/api/employees/15/reactivate');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Nhân viên đang hoạt động.',
      });
    });

    it("[AT-API-043][UC-60,UC-61,UC-62] trả 404 khi không tìm thấy nhân viên", async () => {
      vi.spyOn(prisma.employee, 'findUnique').mockResolvedValue(null);

      const res = await request(app).patch('/api/employees/9999/reactivate');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        status: 'error',
        message: 'Không tìm thấy nhân viên.',
      });
    });
  });
});

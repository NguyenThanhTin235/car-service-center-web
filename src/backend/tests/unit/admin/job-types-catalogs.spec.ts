import { describe, it, expect, vi, beforeEach } from 'vitest';

import { JobTypeService } from '../../../src/services/job-type.service';
import prisma from '../../../src/utils/prisma';
import { SystemCatalogService } from '../../../src/services/system-catalog.service';

vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: { recordSafe: vi.fn().mockResolvedValue(undefined) },
}));

// ============================================================================
// Merged from: tests/unit/admin/job-type-service.spec.ts
// ============================================================================
describe('Unit - JobTypeService (TICKET-ADM-06)', () => {
  const service = new JobTypeService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-JOBT-UT-01: createJobType', () => {
    it("[AT-UT-026][UC-71] ném lỗi khi tên loại công việc đã tồn tại", async () => {
      const findFirstSpy = vi
        .spyOn(prisma.jobType, 'findFirst')
        .mockResolvedValue({ id: 1, name: 'Thay dầu động cơ' } as any);
      const createSpy = vi.spyOn(prisma.jobType, 'create');

      await expect(
        service.createJobType({ name: 'Thay dầu động cơ', description: 'Bảo dưỡng định kỳ' })
      ).rejects.toThrow('Tên loại công việc đã tồn tại.');

      expect(findFirstSpy).toHaveBeenCalledWith({ where: { name: 'Thay dầu động cơ' } });
      expect(createSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-027][UC-71] tạo mới loại công việc thành công khi tên chưa tồn tại", async () => {
      vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue(null);
      const created = {
        id: 10,
        name: 'Cân chỉnh thước lái',
        description: 'Cân bằng góc đặt bánh xe',
        is_active: true,
      };
      const createSpy = vi.spyOn(prisma.jobType, 'create').mockResolvedValue(created as any);

      const result = await service.createJobType({
        name: 'Cân chỉnh thước lái',
        description: 'Cân bằng góc đặt bánh xe',
      });

      expect(createSpy).toHaveBeenCalledWith({
        data: {
          name: 'Cân chỉnh thước lái',
          description: 'Cân bằng góc đặt bánh xe',
        },
      });
      expect(result).toEqual(created);
    });
  });

  describe('ADM-JOBT-UT-02: updateJobType', () => {
    it("[AT-UT-028][UC-73,UC-74] ném lỗi \"Không tìm thấy loại công việc.\" khi ID không tồn tại", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(null);
      const updateSpy = vi.spyOn(prisma.jobType, 'update');

      await expect(service.updateJobType(999, { name: 'Tên mới' })).rejects.toThrow(
        'Không tìm thấy loại công việc.'
      );
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-029][UC-73] ném lỗi khi đổi sang tên đã tồn tại ở bản ghi khác", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 2,
        name: 'Kiểm tra phanh',
        description: 'Phanh trước sau',
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue({
        id: 5,
        name: 'Thay dầu động cơ',
      } as any);
      const updateSpy = vi.spyOn(prisma.jobType, 'update');

      await expect(service.updateJobType(2, { name: 'Thay dầu động cơ' })).rejects.toThrow(
        'Tên loại công việc đã tồn tại.'
      );
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-030][UC-73] cập nhật thành công khi giữ nguyên tên hoặc đổi sang tên chưa tồn tại", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 2,
        name: 'Kiểm tra phanh',
        description: 'Cũ',
        is_active: true,
      } as any);
      const findFirstSpy = vi.spyOn(prisma.jobType, 'findFirst').mockResolvedValue(null);
      const updated = {
        id: 2,
        name: 'Kiểm tra hệ thống phanh ABS',
        description: 'Mới',
        is_active: true,
      };
      const updateSpy = vi.spyOn(prisma.jobType, 'update').mockResolvedValue(updated as any);

      const result = await service.updateJobType(2, {
        name: 'Kiểm tra hệ thống phanh ABS',
        description: 'Mới',
        isActive: true,
      });

      expect(findFirstSpy).toHaveBeenCalledWith({
        where: { name: 'Kiểm tra hệ thống phanh ABS' },
      });
      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 2 },
        data: {
          name: 'Kiểm tra hệ thống phanh ABS',
          description: 'Mới',
          is_active: true,
        },
      });
      expect(result).toEqual(updated);
    });
  });

  describe('ADM-JOBT-UT-03: deleteJobType (Business Guard)', () => {
    it("[AT-UT-031][UC-73,UC-74] ném lỗi \"Không tìm thấy loại công việc.\" khi ID không tồn tại", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(null);

      await expect(service.deleteJobType(404)).rejects.toThrow('Không tìm thấy loại công việc.');
    });

    it("[AT-UT-032][UC-74] chặn xóa khi totalRefs > 0 (có JobTemplate, Job hoặc JobLabour tham chiếu)", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 3,
        name: 'Sửa chữa điện',
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobTemplate, 'count').mockResolvedValue(2);
      vi.spyOn(prisma.job, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.jobLabour, 'count').mockResolvedValue(3);
      const deleteSpy = vi.spyOn(prisma.jobType, 'delete');

      await expect(service.deleteJobType(3)).rejects.toThrow(
        'Không thể xóa loại công việc "Sửa chữa điện" vì đang được sử dụng bởi: 2 mẫu công việc, 1 công việc thực tế, 3 bản ghi nhân công.'
      );
      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-033][UC-74] hard-delete thành công khi totalRefs === 0", async () => {
      vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue({
        id: 4,
        name: 'Loại công việc nháp',
        is_active: true,
      } as any);
      vi.spyOn(prisma.jobTemplate, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.job, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.jobLabour, 'count').mockResolvedValue(0);
      const deleteSpy = vi.spyOn(prisma.jobType, 'delete').mockResolvedValue({ id: 4 } as any);

      const result = await service.deleteJobType(4);

      expect(deleteSpy).toHaveBeenCalledWith({ where: { id: 4 } });
      expect(result).toEqual({ deleted: true });
    });
  });

  describe('getJobTypes pagination & search', () => {
    it("[AT-UT-034][UC-72] lọc theo search và trả về đúng cấu trúc phân trang", async () => {
      vi.spyOn(prisma.jobType, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.jobType, 'findMany').mockResolvedValue([
        { id: 1, name: 'Thay dầu', description: 'Động cơ', is_active: true } as any,
      ]);

      const result = await service.getJobTypes('Thay dầu', 1, 10, false, undefined);

      expect(result.data).toEqual([
        { id: 1, name: 'Thay dầu', description: 'Động cơ', isActive: true },
      ]);
      expect(result.pagination).toEqual({
        totalRecords: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
      });
    });
  });
});

// ============================================================================
// Merged from: tests/unit/admin/job-type-toggle.spec.ts
// ============================================================================
describe('UC-65: Toggle JobType & Filter Inactive From Selection', () => {
  const service = new JobTypeService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-035][UC-73] TOGGLE-JT-01: Tạm ngưng hoạt động loại công việc chuyển sang is_active = false", async () => {
    const mockJobType = {
      id: 3,
      name: 'Chẩn đoán điện động cơ',
      description: 'Quét lỗi bằng máy chẩn đoán',
      is_active: true,
    };

    vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(mockJobType as any);
    const updateSpy = vi.spyOn(prisma.jobType, 'update').mockResolvedValue({
      ...mockJobType,
      is_active: false,
    } as any);

    const result = await service.toggleJobType(3);

    expect(prisma.jobType.findUnique).toHaveBeenCalledWith({ where: { id: 3 } });
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { is_active: false },
    });
    expect(result.isActive).toBe(false);
  });

  it("[AT-UT-036][UC-73] TOGGLE-JT-02: Kích hoạt lại loại công việc chuyển sang is_active = true", async () => {
    const mockJobType = {
      id: 3,
      name: 'Chẩn đoán điện động cơ',
      description: 'Quét lỗi bằng máy chẩn đoán',
      is_active: false,
    };

    vi.spyOn(prisma.jobType, 'findUnique').mockResolvedValue(mockJobType as any);
    const updateSpy = vi.spyOn(prisma.jobType, 'update').mockResolvedValue({
      ...mockJobType,
      is_active: true,
    } as any);

    const result = await service.toggleJobType(3);

    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { is_active: true },
    });
    expect(result.isActive).toBe(true);
  });

  it("[AT-UT-037][UC-72] FILTER-JT-01: Lọc loại công việc với isActive = true khi thêm công việc vào phiếu dịch vụ", async () => {
    const countSpy = vi.spyOn(prisma.jobType, 'count').mockResolvedValue(1);
    const findManySpy = vi.spyOn(prisma.jobType, 'findMany').mockResolvedValue([
      {
        id: 1,
        name: 'Bảo dưỡng nhanh',
        description: '',
        is_active: true,
      } as any,
    ]);

    const result = await service.getJobTypes(undefined, 1, 10, false, true);

    expect(countSpy).toHaveBeenCalledWith({
      where: { is_active: true },
    });
    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { is_active: true },
      })
    );
    expect(result.data.length).toBe(1);
    expect(result.data[0].isActive).toBe(true);
  });
});

// ============================================================================
// Merged from: tests/unit/admin/system-catalog-service.spec.ts
// ============================================================================
describe('Unit - SystemCatalogService (TICKET-ADM-07)', () => {
  const service = new SystemCatalogService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-SYSCAT-UT-01: getCatalogs', () => {
    it("[AT-UT-038][UC-76] lọc theo search, catalogType, phân trang và loại bỏ bản ghi __* khỏi typeCounts & data", async () => {
      const findManySpy = vi
        .spyOn(prisma.systemCatalog, 'findMany')
        .mockResolvedValueOnce([
          {
            id: 1,
            catalog_type: 'UOM',
            name: 'Lít',
            description: 'Đơn vị thể tích',
            is_active: true,
            sort_order: 1,
          } as any,
          {
            id: 99,
            catalog_type: 'UOM',
            name: '__INTERNAL_UOM__',
            description: 'Hidden config',
            is_active: true,
            sort_order: 99,
          } as any,
        ])
        .mockResolvedValueOnce([
          { catalog_type: 'UOM', name: 'Lít' },
          { catalog_type: 'UOM', name: 'Chai' },
          { catalog_type: 'CANCEL_REASON', name: 'Khách đổi ý' },
          { catalog_type: 'TERMS', name: '__BOOKING_CONFIG__' },
          { catalog_type: 'TERMS', name: 'Điều khoản chung' },
        ] as any);

      const result = await service.getCatalogs('Lít', 'UOM', 1, 5);

      expect(findManySpy).toHaveBeenNthCalledWith(1, {
        where: { name: { contains: 'Lít' }, catalog_type: 'UOM' },
        orderBy: [{ catalog_type: 'asc' }, { sort_order: 'asc' }],
      });
      expect(findManySpy).toHaveBeenNthCalledWith(2, {
        select: { catalog_type: true, name: true },
      });
      expect(result.data).toEqual([
        {
          id: 1,
          catalogType: 'UOM',
          name: 'Lít',
          description: 'Đơn vị thể tích',
          isActive: true,
          sortOrder: 1,
        },
      ]);
      expect(result.pagination).toEqual({
        totalRecords: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 5,
      });
      expect(result.typeCounts).toEqual({
        UOM: 2,
        CANCEL_REASON: 1,
        ADJUST_REASON: 0,
        TERMS: 1,
        BRAND: 0,
      });
    });
  });

  describe('ADM-SYSCAT-UT-02: createCatalog', () => {
    it("[AT-UT-039][UC-75] chặn tạo khi trùng cặp (catalog_type, name)", async () => {
      const findFirstSpy = vi
        .spyOn(prisma.systemCatalog, 'findFirst')
        .mockResolvedValue({ id: 2, catalog_type: 'UOM', name: 'Cái' } as any);
      const createSpy = vi.spyOn(prisma.systemCatalog, 'create');

      await expect(
        service.createCatalog({
          catalogType: 'UOM' as any,
          name: 'Cái',
          description: 'Đơn vị đếm',
          sortOrder: 1,
        })
      ).rejects.toThrow('Tên danh mục đã tồn tại trong nhóm này.');

      expect(findFirstSpy).toHaveBeenCalledWith({
        where: { catalog_type: 'UOM', name: 'Cái' },
      });
      expect(createSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-040][UC-75] cho phép tạo khi cùng name nhưng khác catalog_type", async () => {
      const findFirstSpy = vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);
      const created = {
        id: 15,
        catalog_type: 'TERMS',
        name: 'Khác',
        description: 'Điều khoản khác',
        sort_order: 4,
        is_active: true,
      };
      const createSpy = vi.spyOn(prisma.systemCatalog, 'create').mockResolvedValue(created as any);

      const result = await service.createCatalog({
        catalogType: 'TERMS' as any,
        name: 'Khác',
        description: 'Điều khoản khác',
        sortOrder: 4,
      });

      expect(findFirstSpy).toHaveBeenCalledWith({
        where: { catalog_type: 'TERMS', name: 'Khác' },
      });
      expect(createSpy).toHaveBeenCalledWith({
        data: {
          catalog_type: 'TERMS',
          name: 'Khác',
          description: 'Điều khoản khác',
          sort_order: 4,
        },
      });
      expect(result).toEqual(created);
    });
  });

  describe('ADM-SYSCAT-UT-03: updateCatalog', () => {
    it("[AT-UT-041][UC-77] ném lỗi \"Không tìm thấy danh mục chung.\" khi ID không tồn tại", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue(null);

      await expect(service.updateCatalog(999, { name: 'Bộ' })).rejects.toThrow(
        'Không tìm thấy danh mục chung.'
      );
    });

    it("[AT-UT-042][UC-77] chặn cập nhật khi đổi sang tên đã tồn tại trong cùng catalog_type", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 3,
        catalog_type: 'UOM',
        name: 'Cái',
      } as any);
      vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue({
        id: 1,
        catalog_type: 'UOM',
        name: 'Bộ',
      } as any);
      const updateSpy = vi.spyOn(prisma.systemCatalog, 'update');

      await expect(service.updateCatalog(3, { name: 'Bộ' })).rejects.toThrow(
        'Tên danh mục đã tồn tại trong nhóm này.'
      );
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-043][UC-77] cập nhật name, description, isActive, sortOrder thành công", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 3,
        catalog_type: 'UOM',
        name: 'Cái',
      } as any);
      vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);
      const updated = {
        id: 3,
        catalog_type: 'UOM',
        name: 'Chiếc',
        description: 'Đơn vị chiếc',
        is_active: false,
        sort_order: 9,
      };
      const updateSpy = vi.spyOn(prisma.systemCatalog, 'update').mockResolvedValue(updated as any);

      const result = await service.updateCatalog(3, {
        name: 'Chiếc',
        description: 'Đơn vị chiếc',
        isActive: false,
        sortOrder: 9,
      });

      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 3 },
        data: {
          name: 'Chiếc',
          description: 'Đơn vị chiếc',
          is_active: false,
          sort_order: 9,
        },
      });
      expect(result).toEqual(updated);
    });
  });

  describe('ADM-SYSCAT-UT-04: toggleCatalog', () => {
    it("[AT-UT-044][UC-77] đảo trạng thái is_active từ true sang false", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 4,
        is_active: true,
      } as any);
      const updateSpy = vi.spyOn(prisma.systemCatalog, 'update').mockResolvedValue({
        id: 4,
        is_active: false,
      } as any);

      const result = await service.toggleCatalog(4);

      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 4 },
        data: { is_active: false },
      });
      expect(result).toEqual({ isActive: false });
    });

    it("[AT-UT-045][UC-77,UC-78] ném lỗi khi không tìm thấy danh mục", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue(null);

      await expect(service.toggleCatalog(404)).rejects.toThrow('Không tìm thấy danh mục chung.');
    });
  });

  describe('ADM-SYSCAT-UT-05: deleteCatalog (Business Guard)', () => {
    it("[AT-UT-046][UC-77,UC-78] ném lỗi khi không tìm thấy danh mục", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue(null);

      await expect(service.deleteCatalog(404)).rejects.toThrow('Không tìm thấy danh mục chung.');
    });

    it("[AT-UT-047][UC-78] chặn xóa khi _count.part_categories > 0 hoặc _count.brand_items > 0", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 5,
        name: 'Lít',
        _count: { part_categories: 2, brand_items: 0 },
      } as any);
      const deleteSpy = vi.spyOn(prisma.systemCatalog, 'delete');

      await expect(service.deleteCatalog(5)).rejects.toThrow(
        'Không thể xóa danh mục này do đã phát sinh liên kết dữ liệu trong hệ thống. Bạn có thể chọn vô hiệu hóa thay thế.'
      );
      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it("[AT-UT-048][UC-78] hard-delete thành công khi part_categories === 0 và brand_items === 0", async () => {
      vi.spyOn(prisma.systemCatalog, 'findUnique').mockResolvedValue({
        id: 8,
        name: 'Danh mục nháp',
        _count: { part_categories: 0, brand_items: 0 },
      } as any);
      const deleteSpy = vi.spyOn(prisma.systemCatalog, 'delete').mockResolvedValue({ id: 8 } as any);

      const result = await service.deleteCatalog(8);

      expect(deleteSpy).toHaveBeenCalledWith({ where: { id: 8 } });
      expect(result).toEqual({ id: 8, name: 'Danh mục nháp' });
    });
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ServiceService } from '../../../src/services/service.service';
import prisma from '../../../src/utils/prisma';
import { ServiceCategoryService } from '../../../src/services/service-category.service';

vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: { recordSafe: vi.fn().mockResolvedValue(undefined) },
}));

// ============================================================================
// Merged from: tests/unit/admin/service-service.spec.ts
// ============================================================================
describe('Unit - ServiceService (TICKET-ADM-05)', () => {
  const service = new ServiceService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-SRV-UT-01: getCategories & getServices', () => {
    it("[AT-UT-070][UC-64] getCategories lấy ServiceCategory active sắp xếp theo sort_order asc", async () => {
      const findManySpy = vi.spyOn(prisma.serviceCategory, 'findMany').mockResolvedValue([
        { id: 1, name: 'Bảo dưỡng', is_active: true, sort_order: 1 } as any,
      ]);

      const result = await service.getCategories();

      expect(findManySpy).toHaveBeenCalledWith({
        where: { is_active: true },
        orderBy: { sort_order: 'asc' },
      });
      expect(result).toHaveLength(1);
    });

    it("[AT-UT-071][UC-64] getServices hỗ trợ search, categoryId, isActive và all=true", async () => {
      const countSpy = vi.spyOn(prisma.service, 'count').mockResolvedValue(2);
      const findManySpy = vi.spyOn(prisma.service, 'findMany').mockResolvedValue([
        {
          id: 10,
          name: 'Rửa xe chi tiết',
          description: 'Rửa xe 3 bước',
          pricing_type: 'VEHICLE_SIZE',
          fixed_price: null,
          is_active: true,
          category: { id: 2, name: 'Chăm sóc xe' },
          size_prices: [
            { vehicle_size: 'SMALL', price: 100000 },
            { vehicle_size: 'SUV', price: 150000 },
          ],
          created_at: new Date('2026-01-01T00:00:00Z'),
        } as any,
      ]);

      const result = await service.getServices('Rửa xe', 2, 1, 10, true, true);

      expect(countSpy).toHaveBeenCalledWith({
        where: {
          name: { contains: 'Rửa xe' },
          category_id: 2,
          is_active: true,
        },
      });
      expect(findManySpy).toHaveBeenCalledWith({
        where: {
          name: { contains: 'Rửa xe' },
          category_id: 2,
          is_active: true,
        },
        skip: undefined,
        take: undefined,
        include: {
          category: true,
          size_prices: true,
        },
        orderBy: { name: 'asc' },
      });
      expect(result.data[0]).toMatchObject({
        id: 10,
        name: 'Rửa xe chi tiết',
        pricingType: 'VEHICLE_SIZE',
        isActive: true,
        category: { id: 2, name: 'Chăm sóc xe' },
        sizePrices: [
          { vehicleSize: 'SMALL', price: 100000 },
          { vehicleSize: 'SUV', price: 150000 },
        ],
      });
      expect(result.pagination).toEqual({
        totalRecords: 2,
        totalPages: 1,
        currentPage: 1,
        limit: 2,
      });
    });
  });

  describe('ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS)', () => {
    it("[AT-UT-072][UC-63] ném lỗi khi categoryId không tồn tại", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue(null);

      await expect(
        service.createService({
          categoryId: 999,
          name: 'Thay nhớt',
          pricingType: 'FIXED',
          fixedPrice: 500000,
        })
      ).rejects.toThrow('Không tìm thấy danh mục cha.');
    });

    it("[AT-UT-073][UC-63] FIXED: chặn fixedPrice < 1000, số thập phân, hoặc không chia hết cho 1000", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({ id: 1 } as any);

      await expect(
        service.createService({
          categoryId: 1,
          name: 'Dịch vụ A',
          pricingType: 'FIXED',
          fixedPrice: 500,
        })
      ).rejects.toThrow('Đơn giá cố định tối thiểu phải từ 1.000 ₫ trở lên.');

      await expect(
        service.createService({
          categoryId: 1,
          name: 'Dịch vụ A',
          pricingType: 'FIXED',
          fixedPrice: 1500.5,
        })
      ).rejects.toThrow('Đơn giá cố định phải là số nguyên (VNĐ), không được là số thập phân.');

      await expect(
        service.createService({
          categoryId: 1,
          name: 'Dịch vụ A',
          pricingType: 'FIXED',
          fixedPrice: 1000232,
        })
      ).rejects.toThrow('Đơn giá cố định phải tròn theo đơn vị nghìn đồng');
    });

    it("[AT-UT-074][UC-63] FIXED & LABOUR_PARTS: tạo thành công trong $transaction", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({ id: 1 } as any);

      const txCreate = vi.fn().mockResolvedValue({ id: 15 });
      const txFindUnique = vi.fn().mockResolvedValue({
        id: 15,
        name: 'Kiểm tra tổng quát',
        pricing_type: 'FIXED',
        fixed_price: 200000,
      });

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback({
          service: { create: txCreate, findUnique: txFindUnique },
          vehicleSizePrice: { createMany: vi.fn() },
        });
      });

      const createdFixed = await service.createService({
        categoryId: 1,
        name: 'Kiểm tra tổng quát',
        pricingType: 'FIXED',
        fixedPrice: 200000,
      });

      expect(txCreate).toHaveBeenCalledWith({
        data: {
          category_id: 1,
          name: 'Kiểm tra tổng quát',
          description: undefined,
          pricing_type: 'FIXED',
          fixed_price: 200000,
          warranty_months: 0,
        },
      });
      expect(createdFixed?.id).toBe(15);

      await service.createService({
        categoryId: 1,
        name: 'Sửa chữa động cơ',
        pricingType: 'LABOUR_PARTS',
      });

      expect(txCreate).toHaveBeenLastCalledWith({
        data: {
          category_id: 1,
          name: 'Sửa chữa động cơ',
          description: undefined,
          pricing_type: 'LABOUR_PARTS',
          fixed_price: null,
          warranty_months: 0,
        },
      });
    });
  });

  describe('ADM-SRV-UT-03: createService (VEHICLE_SIZE)', () => {
    it("[AT-UT-075][UC-63] yêu cầu sizePrices không rỗng và từng giá phải là bội số 1000 >= 1000", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({ id: 1 } as any);

      await expect(
        service.createService({
          categoryId: 1,
          name: 'Rửa xe',
          pricingType: 'VEHICLE_SIZE',
          sizePrices: [],
        })
      ).rejects.toThrow('Vui lòng nhập đơn giá cho ít nhất một cỡ xe.');

      await expect(
        service.createService({
          categoryId: 1,
          name: 'Rửa xe',
          pricingType: 'VEHICLE_SIZE',
          sizePrices: [{ vehicleSize: 'SMALL', price: 500 }],
        })
      ).rejects.toThrow('Đơn giá cho cỡ xe SMALL tối thiểu phải từ 1.000 ₫ trở lên.');

      await expect(
        service.createService({
          categoryId: 1,
          name: 'Rửa xe',
          pricingType: 'VEHICLE_SIZE',
          sizePrices: [{ vehicleSize: 'SUV', price: 125500 }],
        })
      ).rejects.toThrow('Đơn giá cho cỡ xe SUV phải tròn theo đơn vị nghìn đồng');
    });

    it("[AT-UT-076][UC-63] lưu bản ghi VehicleSizePrice vào DB trong $transaction khi hợp lệ", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({ id: 2 } as any);

      const txCreate = vi.fn().mockResolvedValue({ id: 30 });
      const txSizeCreateMany = vi.fn().mockResolvedValue({ count: 2 });
      const txFindUnique = vi.fn().mockResolvedValue({
        id: 30,
        name: 'Phủ gầm chống rỉ',
        pricing_type: 'VEHICLE_SIZE',
        size_prices: [
          { vehicle_size: 'SMALL', price: 2500000 },
          { vehicle_size: 'SUV', price: 3500000 },
        ],
      });

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback({
          service: { create: txCreate, findUnique: txFindUnique },
          vehicleSizePrice: { createMany: txSizeCreateMany },
        });
      });

      const result = await service.createService({
        categoryId: 2,
        name: 'Phủ gầm chống rỉ',
        pricingType: 'VEHICLE_SIZE',
        sizePrices: [
          { vehicleSize: 'SMALL', price: 2500000 },
          { vehicleSize: 'SUV', price: 3500000 },
        ],
      });

      expect(txSizeCreateMany).toHaveBeenCalledWith({
        data: [
          { service_id: 30, vehicle_size: 'SMALL', price: 2500000 },
          { service_id: 30, vehicle_size: 'SUV', price: 3500000 },
        ],
        skipDuplicates: true,
      });
      expect(result?.size_prices).toHaveLength(2);
    });
  });

  describe('ADM-SRV-UT-04: updateService', () => {
    it("[AT-UT-077][UC-65] ném lỗi khi không tìm thấy dịch vụ", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(null);

      await expect(service.updateService(999, { name: 'Test' })).rejects.toThrow(
        'Không tìm thấy danh mục dịch vụ.'
      );
    });

    it("[AT-UT-078][UC-65] validate giá khi cập nhật sang FIXED hoặc VEHICLE_SIZE", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue({ id: 5 } as any);

      await expect(
        service.updateService(5, { pricingType: 'FIXED', fixedPrice: 1200 })
      ).rejects.toThrow('Đơn giá cố định phải tròn theo đơn vị nghìn đồng');

      await expect(
        service.updateService(5, { pricingType: 'VEHICLE_SIZE', sizePrices: [] })
      ).rejects.toThrow('Vui lòng nhập đơn giá cho ít nhất một cỡ xe.');
    });

    it("[AT-UT-079][UC-65] thay thế toàn bộ VehicleSizePrice (deleteMany + createMany) trong $transaction", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue({ id: 5 } as any);

      const txUpdate = vi.fn().mockResolvedValue({ id: 5 });
      const txDeleteMany = vi.fn().mockResolvedValue({ count: 1 });
      const txCreateMany = vi.fn().mockResolvedValue({ count: 2 });
      const txFindUnique = vi.fn().mockResolvedValue({
        id: 5,
        name: 'Đánh bóng xe',
        pricing_type: 'VEHICLE_SIZE',
        size_prices: [
          { vehicle_size: 'MEDIUM', price: 1200000 },
          { vehicle_size: 'LARGE', price: 1500000 },
        ],
      });

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        return callback({
          service: { update: txUpdate, findUnique: txFindUnique },
          vehicleSizePrice: { deleteMany: txDeleteMany, createMany: txCreateMany },
        });
      });

      const result = await service.updateService(5, {
        name: 'Đánh bóng xe',
        pricingType: 'VEHICLE_SIZE',
        sizePrices: [
          { vehicleSize: 'MEDIUM', price: 1200000 },
          { vehicleSize: 'LARGE', price: 1500000 },
        ],
      });

      expect(txDeleteMany).toHaveBeenCalledWith({ where: { service_id: 5 } });
      expect(txCreateMany).toHaveBeenCalledWith({
        data: [
          { service_id: 5, vehicle_size: 'MEDIUM', price: 1200000 },
          { service_id: 5, vehicle_size: 'LARGE', price: 1500000 },
        ],
        skipDuplicates: true,
      });
      expect(result?.id).toBe(5);
    });
  });
});

// ============================================================================
// Merged from: tests/unit/admin/service-delete.spec.ts
// ============================================================================
describe('UC-61b: Service Deletion & History Guardrails (Xóa dịch vụ)', () => {
  const service = new ServiceService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng', () => {
    it("[AT-UT-080][UC-66] DEL-SVC-01: Chặn xóa vĩnh viễn dịch vụ có trong wo_services và chuyển sang trạng thái Ngừng cung cấp", async () => {
      const mockServiceWithWo = {
        id: 10,
        name: 'Thay dầu nhớt máy và lọc dầu',
        is_active: true,
        _count: {
          wo_services: 3,
          appt_services: 0,
          intake_services: 0,
        },
      };

      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockServiceWithWo as any);
      const updateSpy = vi.spyOn(prisma.service, 'update').mockResolvedValue({
        id: 10,
        is_active: false,
      } as any);
      const deleteSpy = vi.spyOn(prisma.service, 'delete').mockResolvedValue({} as any);

      const result = await service.deleteService(10);

      expect(prisma.service.findUnique).toHaveBeenCalledWith({
        where: { id: 10 },
        include: {
          _count: {
            select: {
              wo_services: true,
              appt_services: true,
              intake_services: true,
            },
          },
        },
      });

      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 10 },
        data: { is_active: false },
      });
      expect(deleteSpy).not.toHaveBeenCalled();

      expect(result.deleted).toBe(false);
      expect(result.isDeactivated).toBe(true);
      expect(result.message).toBe(
        'Không thể xóa dịch vụ này vì đã có lịch sử sửa chữa của khách hàng tham chiếu. Hệ thống sẽ chuyển dịch vụ sang trạng thái Ngừng cung cấp để bảo toàn lịch sử.'
      );
    });

    it("[AT-UT-081][UC-66] DEL-SVC-02: Chặn xóa vĩnh viễn khi dịch vụ có trong lịch hẹn hoặc biên bản tiếp nhận", async () => {
      const mockServiceWithAppt = {
        id: 12,
        name: 'Vệ sinh họng nạp động cơ',
        is_active: true,
        _count: {
          wo_services: 0,
          appt_services: 2,
          intake_services: 1,
        },
      };

      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockServiceWithAppt as any);
      const updateSpy = vi.spyOn(prisma.service, 'update').mockResolvedValue({
        id: 12,
        is_active: false,
      } as any);

      const result = await service.deleteService(12);

      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 12 },
        data: { is_active: false },
      });
      expect(result.deleted).toBe(false);
      expect(result.isDeactivated).toBe(true);
      expect(result.message).toBe(
        'Không thể xóa dịch vụ này vì đã có lịch sử sửa chữa của khách hàng tham chiếu. Hệ thống sẽ chuyển dịch vụ sang trạng thái Ngừng cung cấp để bảo toàn lịch sử.'
      );
    });
  });

  describe('Trường hợp 2: Xóa vĩnh viễn dịch vụ vừa tạo nhầm chưa từng phát sinh bất kỳ giao dịch nào', () => {
    it("[AT-UT-082][UC-66] DEL-SVC-03: Xóa hoàn toàn dịch vụ khỏi DB khi chưa từng phát sinh giao dịch", async () => {
      const mockServiceNew = {
        id: 99,
        name: 'Dịch vụ tạo thử nghiệm nhầm',
        is_active: true,
        _count: {
          wo_services: 0,
          appt_services: 0,
          intake_services: 0,
        },
      };

      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockServiceNew as any);

      const vehicleSizePriceDeleteSpy = vi.fn().mockResolvedValue({ count: 2 });
      const jobTemplateUpdateSpy = vi.fn().mockResolvedValue({ count: 0 });
      const inspectionTemplateUpdateSpy = vi.fn().mockResolvedValue({ count: 0 });
      const serviceDeleteSpy = vi.fn().mockResolvedValue({ id: 99 });

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          vehicleSizePrice: { deleteMany: vehicleSizePriceDeleteSpy },
          jobTemplate: { updateMany: jobTemplateUpdateSpy },
          inspectionTemplate: { updateMany: inspectionTemplateUpdateSpy },
          service: { delete: serviceDeleteSpy },
        };
        return callback(txMock);
      });

      const result = await service.deleteService(99);

      expect(vehicleSizePriceDeleteSpy).toHaveBeenCalledWith({
        where: { service_id: 99 },
      });
      expect(jobTemplateUpdateSpy).toHaveBeenCalledWith({
        where: { service_id: 99 },
        data: { service_id: null },
      });
      expect(inspectionTemplateUpdateSpy).toHaveBeenCalledWith({
        where: { service_id: 99 },
        data: { service_id: null },
      });
      expect(serviceDeleteSpy).toHaveBeenCalledWith({
        where: { id: 99 },
      });

      expect(result.deleted).toBe(true);
      expect(result.isDeactivated).toBe(false);
      expect(result.message).toBe('Đã xóa dịch vụ thành công');
      expect(result.data).toEqual({ id: 99 });
    });
  });

  describe('Xử lý lỗi ngoại lệ', () => {
    it("[AT-UT-083][UC-66] DEL-SVC-04: Báo lỗi khi không tìm thấy id dịch vụ cần xóa", async () => {
      vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(null);

      await expect(service.deleteService(99999)).rejects.toThrow('Không tìm thấy danh mục dịch vụ.');
    });
  });
});

// ============================================================================
// Merged from: tests/unit/admin/service-toggle-active.spec.ts
// ============================================================================
describe('UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng', () => {
  const service = new ServiceService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-084][UC-65] TOGGLE-01: Tắt dịch vụ chuyển sang isActive = false (Ngừng cung cấp)", async () => {
    const mockService = {
      id: 20,
      name: 'Rửa xe bọt tuyết',
      is_active: true,
    };

    vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockService as any);
    const updateSpy = vi.spyOn(prisma.service, 'update').mockResolvedValue({
      ...mockService,
      is_active: false,
    } as any);

    const result = await service.toggleService(20);

    expect(prisma.service.findUnique).toHaveBeenCalledWith({ where: { id: 20 } });
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 20 },
      data: { is_active: false },
    });
    expect(result.isActive).toBe(false);
  });

  it("[AT-UT-085][UC-65] TOGGLE-02: Bật lại dịch vụ chuyển sang isActive = true (Hoạt động bình thường)", async () => {
    const mockService = {
      id: 20,
      name: 'Rửa xe bọt tuyết',
      is_active: false,
    };

    vi.spyOn(prisma.service, 'findUnique').mockResolvedValue(mockService as any);
    const updateSpy = vi.spyOn(prisma.service, 'update').mockResolvedValue({
      ...mockService,
      is_active: true,
    } as any);

    const result = await service.toggleService(20);

    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 20 },
      data: { is_active: true },
    });
    expect(result.isActive).toBe(true);
  });

  it("[AT-UT-086][UC-64] FILTER-01: getServices lọc isActive=true khi Cố vấn và Khách hàng yêu cầu dịch vụ đang mở", async () => {
    const countSpy = vi.spyOn(prisma.service, 'count').mockResolvedValue(1);
    const findManySpy = vi.spyOn(prisma.service, 'findMany').mockResolvedValue([
      {
        id: 1,
        name: 'Thay dầu nhớt',
        description: '',
        pricing_type: 'FIXED',
        fixed_price: 250000,
        is_active: true,
        category: { id: 1, name: 'Bảo dưỡng' },
        size_prices: [],
        created_at: new Date(),
      } as any,
    ]);

    const result = await service.getServices(undefined, undefined, 1, 10, false, true);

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
// Merged from: tests/unit/admin/service-category-service.spec.ts
// ============================================================================
describe('Unit - ServiceCategoryService (TICKET-ADM-04)', () => {
  const service = new ServiceCategoryService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ADM-CAT-UT-01: getCategories', () => {
    it("[AT-UT-087][UC-68] lọc theo search, phân trang và map đúng templatesCount (_count.services)", async () => {
      const countSpy = vi.spyOn(prisma.serviceCategory, 'count').mockResolvedValue(12);
      const findManySpy = vi.spyOn(prisma.serviceCategory, 'findMany').mockResolvedValue([
        {
          id: 2,
          name: 'Bảo dưỡng định kỳ',
          description: 'Các gói bảo dưỡng theo km',
          is_active: true,
          sort_order: 2,
          _count: { services: 5 },
        } as any,
        {
          id: 3,
          name: 'Bảo dưỡng phanh',
          description: null,
          is_active: false,
          sort_order: 3,
          _count: { services: 0 },
        } as any,
      ]);

      const result = await service.getCategories('Bảo dưỡng', 2, 5);

      expect(countSpy).toHaveBeenCalledWith({
        where: { name: { contains: 'Bảo dưỡng' } },
      });
      expect(findManySpy).toHaveBeenCalledWith({
        where: { name: { contains: 'Bảo dưỡng' } },
        skip: 5,
        take: 5,
        orderBy: { sort_order: 'asc' },
        include: {
          _count: {
            select: { services: true },
          },
        },
      });
      expect(result.data).toEqual([
        {
          id: 2,
          name: 'Bảo dưỡng định kỳ',
          description: 'Các gói bảo dưỡng theo km',
          isActive: true,
          sortOrder: 2,
          templatesCount: 5,
        },
        {
          id: 3,
          name: 'Bảo dưỡng phanh',
          description: null,
          isActive: false,
          sortOrder: 3,
          templatesCount: 0,
        },
      ]);
      expect(result.pagination).toEqual({
        totalRecords: 12,
        totalPages: 3,
        currentPage: 2,
        limit: 5,
      });
    });

    it("[AT-UT-088][UC-68] không truyền search thì where rỗng và dùng mặc định page=1, limit=10", async () => {
      const countSpy = vi.spyOn(prisma.serviceCategory, 'count').mockResolvedValue(0);
      const findManySpy = vi.spyOn(prisma.serviceCategory, 'findMany').mockResolvedValue([]);

      const result = await service.getCategories();

      expect(countSpy).toHaveBeenCalledWith({ where: {} });
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          skip: 0,
          take: 10,
        })
      );
      expect(result.data).toEqual([]);
      expect(result.pagination).toEqual({
        totalRecords: 0,
        totalPages: 0,
        currentPage: 1,
        limit: 10,
      });
    });
  });

  describe('ADM-CAT-UT-02: createCategory', () => {
    it("[AT-UT-089][UC-67] tự động tính sort_order = count + 1 và mặc định is_active = true", async () => {
      const countSpy = vi.spyOn(prisma.serviceCategory, 'count').mockResolvedValue(4);
      const createSpy = vi.spyOn(prisma.serviceCategory, 'create').mockResolvedValue({
        id: 5,
        name: 'Đồng sơn',
        description: 'Sơn sửa thân vỏ',
        is_active: true,
        sort_order: 5,
      } as any);

      const result = await service.createCategory({
        name: 'Đồng sơn',
        description: 'Sơn sửa thân vỏ',
      });

      expect(countSpy).toHaveBeenCalledTimes(1);
      expect(createSpy).toHaveBeenCalledWith({
        data: {
          name: 'Đồng sơn',
          description: 'Sơn sửa thân vỏ',
          is_active: true,
          sort_order: 5,
        },
      });
      expect(result.sort_order).toBe(5);
      expect(result.is_active).toBe(true);
    });

    it("[AT-UT-090][UC-67] tôn trọng isActive = false khi được truyền tường minh", async () => {
      vi.spyOn(prisma.serviceCategory, 'count').mockResolvedValue(2);
      const createSpy = vi.spyOn(prisma.serviceCategory, 'create').mockResolvedValue({
        id: 3,
        name: 'Nhóm tạm ẩn',
        is_active: false,
        sort_order: 3,
      } as any);

      await service.createCategory({ name: 'Nhóm tạm ẩn', isActive: false });

      expect(createSpy).toHaveBeenCalledWith({
        data: {
          name: 'Nhóm tạm ẩn',
          description: undefined,
          is_active: false,
          sort_order: 3,
        },
      });
    });
  });

  describe('ADM-CAT-UT-03: updateCategory', () => {
    it("[AT-UT-091][UC-69] cập nhật name, description, isActive khi nhóm dịch vụ tồn tại", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue({
        id: 7,
        name: 'Tên cũ',
        is_active: true,
      } as any);
      const updateSpy = vi.spyOn(prisma.serviceCategory, 'update').mockResolvedValue({
        id: 7,
        name: 'Tên mới',
        description: 'Mô tả mới',
        is_active: false,
      } as any);

      const result = await service.updateCategory(7, {
        name: 'Tên mới',
        description: 'Mô tả mới',
        isActive: false,
      });

      expect(prisma.serviceCategory.findUnique).toHaveBeenCalledWith({ where: { id: 7 } });
      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 7 },
        data: {
          name: 'Tên mới',
          description: 'Mô tả mới',
          is_active: false,
        },
      });
      expect(result.name).toBe('Tên mới');
    });

    it("[AT-UT-092][UC-69] ném lỗi \"Không tìm thấy nhóm dịch vụ.\" khi ID không tồn tại", async () => {
      vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue(null);
      const updateSpy = vi.spyOn(prisma.serviceCategory, 'update');

      await expect(service.updateCategory(999, { name: 'Test' })).rejects.toThrow(
        'Không tìm thấy nhóm dịch vụ.'
      );
      expect(updateSpy).not.toHaveBeenCalled();
    });
  });
});

// ============================================================================
// Merged from: tests/unit/admin/service-category-delete.spec.ts
// ============================================================================
describe('UC-65: Service Category Deletion & Deactivation Guards', () => {
  const service = new ServiceCategoryService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-093][UC-70] Xóa nhóm danh mục dịch vụ đang chứa các dịch vụ con phụ thuộc -> không xóa, chuyển sang Vô hiệu hóa", async () => {
    const mockCategoryWithServices = {
      id: 5,
      name: 'Bảo dưỡng định kỳ',
      is_active: true,
      _count: {
        services: 4,
      },
    };

    vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue(mockCategoryWithServices as any);
    const updateSpy = vi.spyOn(prisma.serviceCategory, 'update').mockResolvedValue({
      id: 5,
      is_active: false,
    } as any);
    const deleteSpy = vi.spyOn(prisma.serviceCategory, 'delete').mockResolvedValue({} as any);

    const result = await service.deleteCategory(5);

    expect(prisma.serviceCategory.findUnique).toHaveBeenCalledWith({
      where: { id: 5 },
      include: { _count: { select: { services: true } } },
    });
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { is_active: false },
    });
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(result.deleted).toBe(false);
    expect(result.message).toBe('danh mục dịch vụ đã có dịch vụ phụ thuộc, đã được vô hiệu hóa thành công.');
  });

  it("[AT-UT-094][UC-70] Xóa vĩnh viễn nhóm danh mục dịch vụ không có dịch vụ nào phụ thuộc -> xóa vĩnh viễn khỏi DB", async () => {
    const mockCategoryEmpty = {
      id: 9,
      name: 'Nhóm dịch vụ mới tạo chưa có dịch vụ',
      is_active: true,
      _count: {
        services: 0,
      },
    };

    vi.spyOn(prisma.serviceCategory, 'findUnique').mockResolvedValue(mockCategoryEmpty as any);
    const updateSpy = vi.spyOn(prisma.serviceCategory, 'update');
    const deleteSpy = vi.spyOn(prisma.serviceCategory, 'delete').mockResolvedValue({} as any);

    const result = await service.deleteCategory(9);

    expect(updateSpy).not.toHaveBeenCalled();
    expect(deleteSpy).toHaveBeenCalledWith({
      where: { id: 9 },
    });
    expect(result.deleted).toBe(true);
    expect(result.message).toBe('Xóa danh mục dịch vụ thành công.');
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../../../src/services/inventory.service';
import prisma from '../../../src/utils/prisma';
import { auditLogService } from '../../../src/services/audit-log.service';

describe('InventoryService - PartCategory Toggle, Delete & Advisor Filtering', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it('TOGGLE-PC-01: Ngừng kinh doanh danh mục phụ tùng chuyển is_active = false (kể cả khi chưa có biến thể)', async () => {
    const mockCategory = {
      id: 10,
      code: 'PC-LOC-GIO',
      name: 'Lọc gió động cơ',
      item_type: 'PART',
      uom_id: 1,
      description: 'Lọc gió tiêu chuẩn',
      is_active: true,
      created_at: new Date(),
    };

    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(mockCategory as any);
    const updateSpy = vi.spyOn(prisma.partCategory, 'update').mockResolvedValue({
      ...mockCategory,
      is_active: false,
      uom: { id: 1, name: 'Cái' },
      _count: { inventory_items: 0 },
    } as any);
    const deleteSpy = vi.spyOn(prisma.partCategory, 'delete').mockResolvedValue(mockCategory as any);

    const result = await service.toggleCategory(10);

    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { is_active: false },
      include: { uom: true, _count: { select: { inventory_items: true } } },
    });
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(result.isActive).toBe(false);
    expect(result.category?.isActive).toBe(false);
  });

  it('TOGGLE-PC-02: Kích hoạt lại danh mục phụ tùng chuyển is_active = true', async () => {
    const mockCategory = {
      id: 10,
      code: 'PC-LOC-GIO',
      name: 'Lọc gió động cơ',
      item_type: 'PART',
      uom_id: 1,
      is_active: false,
      created_at: new Date(),
    };

    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(mockCategory as any);
    vi.spyOn(prisma.partCategory, 'update').mockResolvedValue({
      ...mockCategory,
      is_active: true,
      uom: { id: 1, name: 'Cái' },
      _count: { inventory_items: 2 },
    } as any);

    const result = await service.toggleCategory(10);

    expect(result.isActive).toBe(true);
    expect(result.category?.isActive).toBe(true);
  });

  it('TOGGLE-PC-03: Ném lỗi khi không tìm thấy danh mục phụ tùng', async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(null);

    await expect(service.toggleCategory(999)).rejects.toThrow('Không tìm thấy danh mục phụ tùng');
  });

  it('DEL-PC-01: Xóa danh mục phụ tùng thành công khi chưa có mặt hàng liên kết', async () => {
    const mockCategory = {
      id: 11,
      code: 'PC-TEST',
      name: 'Danh mục nháp',
      _count: { inventory_items: 0 },
    };

    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(mockCategory as any);
    const deleteSpy = vi.spyOn(prisma.partCategory, 'delete').mockResolvedValue(mockCategory as any);

    const result = await service.deleteCategory(11);

    expect(deleteSpy).toHaveBeenCalledWith({ where: { id: 11 } });
    expect(result).toEqual({ deleted: true });
  });

  it('DEL-PC-02: Từ chối xóa danh mục phụ tùng khi đang có mặt hàng liên kết', async () => {
    const mockCategory = {
      id: 12,
      code: 'PC-NHOT',
      name: 'Dầu nhớt động cơ',
      _count: { inventory_items: 3 },
    };

    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(mockCategory as any);
    const deleteSpy = vi.spyOn(prisma.partCategory, 'delete').mockResolvedValue(mockCategory as any);

    await expect(service.deleteCategory(12)).rejects.toThrow(
      'Không thể xóa danh mục "Dầu nhớt động cơ" vì đang có 3 mặt hàng phụ tùng liên kết'
    );
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it('FILTER-PC-01: getItems với activeOnly = true lọc bỏ mặt hàng thuộc danh mục ngừng hoạt động', async () => {
    const findManySpy = vi.spyOn(prisma.inventoryItem, 'findMany').mockResolvedValue([] as any);
    const countSpy = vi.spyOn(prisma.inventoryItem, 'count').mockResolvedValue(0);
    vi.spyOn(prisma, '$queryRaw').mockResolvedValue([] as any);

    await service.getItems('lọc', 'PART' as any, 1, 15, undefined, undefined, undefined, true);

    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          is_active: true,
          part_category: {
            item_type: 'PART',
            is_active: true,
          },
        }),
      })
    );
    expect(countSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          is_active: true,
          part_category: {
            item_type: 'PART',
            is_active: true,
          },
        }),
      })
    );
  });

  it('FILTER-PC-02: getItems mặc định (activeOnly = false) không lọc bỏ danh mục ngừng hoạt động', async () => {
    const findManySpy = vi.spyOn(prisma.inventoryItem, 'findMany').mockResolvedValue([] as any);
    vi.spyOn(prisma.inventoryItem, 'count').mockResolvedValue(0);
    vi.spyOn(prisma, '$queryRaw').mockResolvedValue([] as any);

    await service.getItems(undefined, undefined, 1, 10);

    const calledWhere = findManySpy.mock.calls[0][0]?.where;
    expect(calledWhere?.is_active).toBeUndefined();
    expect(calledWhere?.part_category).toBeUndefined();
  });
});

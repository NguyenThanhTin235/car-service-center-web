import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../../../src/services/inventory.service';
import prisma from '../../../src/utils/prisma';
import { auditLogService } from '../../../src/services/audit-log.service';

describe('InventoryService - InventoryItem Toggle & Delete', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it('TOGGLE-ITEM-01: Tạm ngưng phụ tùng chuyển is_active = false (không tự động xóa)', async () => {
    const mockItem = {
      id: 20,
      sku: 'VT-LOC-A',
      part_category_id: 1,
      brand_id: 2,
      selling_price: 150000,
      average_cost: 100000,
      on_hand: 5,
      reorder_level: 2,
      warranty_months: 6,
      is_active: true,
      created_at: new Date(),
    };

    vi.spyOn(prisma.inventoryItem, 'findUnique').mockResolvedValue(mockItem as any);
    const updateSpy = vi.spyOn(prisma.inventoryItem, 'update').mockResolvedValue({
      ...mockItem,
      is_active: false,
      part_category: { id: 1, code: 'PC-LOC', name: 'Lọc gió', item_type: 'PART', uom_id: 1, is_active: true },
      brand: { id: 2, name: 'Denso' },
    } as any);
    const deleteSpy = vi.spyOn(prisma.inventoryItem, 'delete').mockResolvedValue(mockItem as any);

    const result = await service.toggleItem(20);

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 20 },
        data: { is_active: false },
      })
    );
    expect(deleteSpy).not.toHaveBeenCalled();
    expect(result.isActive).toBe(false);
    expect(result.item?.isActive).toBe(false);
  });

  it('DEL-ITEM-01: Xóa phụ tùng thành công khi chưa có dữ liệu liên kết', async () => {
    const mockItem = { id: 21, sku: 'VT-NHAP-A' };

    vi.spyOn(prisma.inventoryItem, 'findUnique').mockResolvedValue(mockItem as any);
    vi.spyOn(prisma.jobPart, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.goodsReceiptItem, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.jobTemplatePart, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.stockMovement, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.stockAdjustment, 'count').mockResolvedValue(0);
    const deleteSpy = vi.spyOn(prisma.inventoryItem, 'delete').mockResolvedValue(mockItem as any);

    const result = await service.deleteItem(21);

    expect(deleteSpy).toHaveBeenCalledWith({ where: { id: 21 } });
    expect(result).toEqual({ deleted: true });
  });

  it('DEL-ITEM-02: Từ chối xóa phụ tùng khi đã có phiếu nhập hoặc phiếu công việc liên kết', async () => {
    const mockItem = { id: 22, sku: 'VT-USED-A' };

    vi.spyOn(prisma.inventoryItem, 'findUnique').mockResolvedValue(mockItem as any);
    vi.spyOn(prisma.jobPart, 'count').mockResolvedValue(2);
    vi.spyOn(prisma.goodsReceiptItem, 'count').mockResolvedValue(1);
    vi.spyOn(prisma.jobTemplatePart, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.stockMovement, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.stockAdjustment, 'count').mockResolvedValue(0);
    const deleteSpy = vi.spyOn(prisma.inventoryItem, 'delete').mockResolvedValue(mockItem as any);

    await expect(service.deleteItem(22)).rejects.toThrow(
      'Không thể xóa phụ tùng "VT-USED-A" vì đã có dữ liệu liên kết (2 phiếu công việc, 1 phiếu nhập kho)'
    );
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it('DEL-ITEM-03: Ném lỗi khi không tìm thấy phụ tùng', async () => {
    vi.spyOn(prisma.inventoryItem, 'findUnique').mockResolvedValue(null);

    await expect(service.deleteItem(999)).rejects.toThrow('Không tìm thấy phụ tùng');
  });
});

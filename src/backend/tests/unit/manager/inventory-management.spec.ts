import { describe, it, expect, vi, beforeEach } from 'vitest';

import { InventoryService } from '../../../src/services/inventory.service';
import prisma from '../../../src/utils/prisma';
import { auditLogService } from '../../../src/services/audit-log.service';
import { createInventoryItemSchema } from '../../../src/dtos/inventory.dto';

// ============================================================================
// Merged from: tests/unit/inventory/inventory-item-toggle-delete.spec.ts
// ============================================================================
describe('InventoryService - InventoryItem Toggle & Delete', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it("[AT-UT-285][UC-52] TOGGLE-ITEM-01: Tạm ngưng phụ tùng chuyển is_active = false (không tự động xóa)", async () => {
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

  it("[AT-UT-286][UC-52] DEL-ITEM-01: Xóa phụ tùng thành công khi chưa có dữ liệu liên kết", async () => {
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

  it("[AT-UT-287][UC-52] DEL-ITEM-02: Từ chối xóa phụ tùng khi đã có phiếu nhập hoặc phiếu công việc liên kết", async () => {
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

  it("[AT-UT-288][UC-52] DEL-ITEM-03: Ném lỗi khi không tìm thấy phụ tùng", async () => {
    vi.spyOn(prisma.inventoryItem, 'findUnique').mockResolvedValue(null);

    await expect(service.deleteItem(999)).rejects.toThrow('Không tìm thấy phụ tùng');
  });
});

// ============================================================================
// Merged from: tests/unit/inventory/part-category-toggle-delete.spec.ts
// ============================================================================
describe('InventoryService - PartCategory Toggle, Delete & Advisor Filtering', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it("[AT-UT-289][UC-48] TOGGLE-PC-01: Ngừng kinh doanh danh mục phụ tùng chuyển is_active = false (kể cả khi chưa có biến thể)", async () => {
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

  it("[AT-UT-290][UC-48] TOGGLE-PC-02: Kích hoạt lại danh mục phụ tùng chuyển is_active = true", async () => {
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

  it("[AT-UT-291][UC-48] TOGGLE-PC-03: Ném lỗi khi không tìm thấy danh mục phụ tùng", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(null);

    await expect(service.toggleCategory(999)).rejects.toThrow('Không tìm thấy danh mục phụ tùng');
  });

  it("[AT-UT-292][UC-48] DEL-PC-01: Xóa danh mục phụ tùng thành công khi chưa có mặt hàng liên kết", async () => {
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

  it("[AT-UT-293][UC-48] DEL-PC-02: Từ chối xóa danh mục phụ tùng khi đang có mặt hàng liên kết", async () => {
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

  it("[AT-UT-294][UC-46] FILTER-PC-01: getItems với activeOnly = true lọc bỏ mặt hàng thuộc danh mục ngừng hoạt động", async () => {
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

  it("[AT-UT-295][UC-46] FILTER-PC-02: getItems mặc định (activeOnly = false) không lọc bỏ danh mục ngừng hoạt động", async () => {
    const findManySpy = vi.spyOn(prisma.inventoryItem, 'findMany').mockResolvedValue([] as any);
    vi.spyOn(prisma.inventoryItem, 'count').mockResolvedValue(0);
    vi.spyOn(prisma, '$queryRaw').mockResolvedValue([] as any);

    await service.getItems(undefined, undefined, 1, 10);

    const calledWhere = findManySpy.mock.calls[0][0]?.where;
    expect(calledWhere?.is_active).toBeUndefined();
    expect(calledWhere?.part_category).toBeUndefined();
  });
});

// ============================================================================
// Merged from: tests/unit/inventory/goods-receipt-validation.spec.ts
// ============================================================================
describe('InventoryService - Goods Receipt Unit Cost Validation', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-296][UC-53] GR-COST-01: Từ chối phiếu nhập PURCHASE khi đơn giá <= 0", async () => {
    await expect(
      service.createReceipt(
        {
          supplierId: 1,
          receiptType: 'PURCHASE',
          status: 'POSTED',
          receivedDate: new Date().toISOString(),
          taxRate: 0,
          items: [{ itemId: 1, quantity: 2, unitCost: 0, discountRate: 0 }],
        },
        1
      )
    ).rejects.toThrow('Đơn giá nhập hàng từ nhà cung cấp phải lớn hơn 0 đồng.');

    await expect(
      service.createReceipt(
        {
          supplierId: 1,
          receiptType: 'PURCHASE',
          status: 'POSTED',
          receivedDate: new Date().toISOString(),
          taxRate: 0,
          items: [{ itemId: 1, quantity: 2, unitCost: -5000, discountRate: 0 }],
        },
        1
      )
    ).rejects.toThrow('Đơn giá nhập hàng từ nhà cung cấp phải lớn hơn 0 đồng.');
  });

  it("[AT-UT-297][UC-53] GR-COST-02: Từ chối phiếu nhập OPENING_STOCK khi đơn giá < 0", async () => {
    await expect(
      service.createReceipt(
        {
          supplierId: null,
          receiptType: 'OPENING_STOCK',
          status: 'POSTED',
          receivedDate: new Date().toISOString(),
          taxRate: 0,
          items: [{ itemId: 1, quantity: 2, unitCost: -100, discountRate: 0 }],
        },
        1
      )
    ).rejects.toThrow('Đơn giá nhập không được âm');
  });
});

// ============================================================================
// Merged from: tests/unit/inventory/inventory-wac.spec.ts
// ============================================================================
/**
 * Thuật toán tính giá vốn bình quân di động (Moving Weighted Average - MWA)
 * Được áp dụng trực tiếp trong InventoryService.createReceipt (SPEC-INV-01)
 */
function calculateMovingWeightedAverage(
  currentOnHand: number,
  currentAverageCost: number,
  receivedQuantity: number,
  receivedUnitCost: number
): { newOnHand: number; newAverageCost: number } {
  const currentQty = Math.max(0, Math.trunc(currentOnHand));
  const currentCost = Math.max(0, currentAverageCost);
  const recvQty = Math.max(0, Math.trunc(receivedQuantity));
  const recvCost = Math.max(0, receivedUnitCost);

  const newOnHand = currentQty + recvQty;
  let newAverageCost = currentCost;

  if (newOnHand > 0) {
    newAverageCost =
      (currentQty * currentCost + recvQty * recvCost) / newOnHand;
  }

  return {
    newOnHand,
    newAverageCost: Math.round(newAverageCost * 100) / 100,
  };
}

describe('Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52)', () => {
  it("[AT-UT-298][UC-53] WAC-01: Nhập tồn đầu kỳ hoặc nhập lần đầu (currentOnHand = 0)", () => {
    // Kho chưa có hàng, nhập 10 bugi với giá mua 150,000 đ
    const result = calculateMovingWeightedAverage(0, 0, 10, 150000);

    expect(result.newOnHand).toBe(10);
    expect(result.newAverageCost).toBe(150000);
  });

  it("[AT-UT-299][UC-53] WAC-02: Nhập bổ sung với giá cao hơn (Lạm phát giá nhập)", () => {
    // Đang có 10 cái giá 100k (tổng vốn = 1,000,000 đ)
    // Nhập thêm 10 cái giá 120k (tổng vốn nhập = 1,200,000 đ)
    // Tổng vốn mới = 2,200,000 đ / 20 cái = 110,000 đ/cái
    const result = calculateMovingWeightedAverage(10, 100000, 10, 120000);

    expect(result.newOnHand).toBe(20);
    expect(result.newAverageCost).toBe(110000);
  });

  it("[AT-UT-300][UC-53] WAC-03: Nhập bổ sung với giá thấp hơn (Giảm giá từ nhà cung cấp)", () => {
    // Đang có 20 cái giá 110,000 đ (tổng vốn = 2,200,000 đ)
    // Nhập thêm 30 cái giá 90,000 đ (tổng vốn nhập = 2,700,000 đ)
    // Tổng vốn mới = 4,900,000 đ / 50 cái = 98,000 đ/cái
    const result = calculateMovingWeightedAverage(20, 110000, 30, 90000);

    expect(result.newOnHand).toBe(50);
    expect(result.newAverageCost).toBe(98000);
  });

  it("[AT-UT-301][UC-53] WAC-04: Xử lý số lượng nguyên (Tránh số thập phân cho đơn vị cái/bộ)", () => {
    // Nhập 4.7 cái -> tự động truncate còn 4 cái
    const result = calculateMovingWeightedAverage(5, 50000, 4.7, 60000);

    expect(result.newOnHand).toBe(9); // 5 + 4
    // (5 * 50k + 4 * 60k) / 9 = 490,000 / 9 = 54,444.44 đ
    expect(result.newAverageCost).toBe(54444.44);
  });

  it("[AT-UT-302][UC-53] WAC-05: Trường hợp nhập số lượng 0 không làm thay đổi giá vốn", () => {
    const result = calculateMovingWeightedAverage(15, 80000, 0, 95000);

    expect(result.newOnHand).toBe(15);
    expect(result.newAverageCost).toBe(80000);
  });
});

// ============================================================================
// Merged from: tests/unit/inventory/supplier-tax-code.spec.ts
// ============================================================================
describe('InventoryService - Supplier Unique TaxCode Validation', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-303][UC-51] SUP-TAX-01: Từ chối tạo nhà cung cấp khi mã số thuế đã tồn tại ở nhà cung cấp khác", async () => {
    vi.spyOn(prisma.supplier, 'count').mockResolvedValue(1);
    vi.spyOn(prisma.supplier, 'findFirst').mockResolvedValue({ id: 5 } as any);
    const createSpy = vi.spyOn(prisma.supplier, 'create').mockResolvedValue({} as any);

    await expect(
      service.createSupplier({
        name: 'Công ty TNHH Phụ tùng B',
        taxCode: '0301234567',
      })
    ).rejects.toThrow('Mã số thuế này đã tồn tại trên hệ thống cho nhà cung cấp khác.');

    expect(createSpy).not.toHaveBeenCalled();
  });

  it("[AT-UT-304][UC-51] SUP-TAX-02: Từ chối cập nhật nhà cung cấp khi mã số thuế trùng với nhà cung cấp khác", async () => {
    vi.spyOn(prisma.supplier, 'findUnique').mockResolvedValue({
      id: 2,
      code: 'NCC-002',
      name: 'Công ty B',
      tax_code: '0309999999',
      contact_person: null,
      phone: null,
      email: null,
      address: null,
      is_active: true,
    } as any);
    const findFirstSpy = vi.spyOn(prisma.supplier, 'findFirst').mockResolvedValue({ id: 1 } as any);
    const updateSpy = vi.spyOn(prisma.supplier, 'update').mockResolvedValue({} as any);

    await expect(
      service.updateSupplier(2, {
        taxCode: '0301234567',
      })
    ).rejects.toThrow('Mã số thuế này đã tồn tại trên hệ thống cho nhà cung cấp khác.');

    expect(findFirstSpy).toHaveBeenCalledWith({
      where: { tax_code: '0301234567', id: { not: 2 } },
      select: { id: true },
    });
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("[AT-UT-305][UC-51] SUP-TAX-03: Cho phép tạo nhà cung cấp khi để trống mã số thuế (null)", async () => {
    vi.spyOn(prisma.supplier, 'count').mockResolvedValue(2);
    const findFirstSpy = vi.spyOn(prisma.supplier, 'findFirst').mockResolvedValue(null);
    vi.spyOn(prisma.supplier, 'create').mockResolvedValue({
      id: 3,
      code: 'NCC-003',
      name: 'Cửa hàng C',
      tax_code: null,
      contact_person: null,
      phone: null,
      email: null,
      address: null,
      is_active: true,
      created_at: new Date(),
    } as any);

    const res = await service.createSupplier({
      name: 'Cửa hàng C',
      taxCode: '',
    });

    expect(findFirstSpy).not.toHaveBeenCalled();
    expect(res.taxCode).toBeNull();
  });
});

// ============================================================================
// Merged from: tests/unit/inventory/supplier-toggle.spec.ts
// ============================================================================
describe('InventoryService - Supplier Toggle & Inactive Guard', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it("[AT-UT-306][UC-51] TOGGLE-SUP-01: Ngừng hợp tác chuyển is_active = false", async () => {
    const mockSupplier = {
      id: 5,
      code: 'NCC-005',
      name: 'Kho vật tư ô tô Phú Mỹ',
      tax_code: '0301234567',
      contact_person: 'Nguyễn Văn A',
      phone: '0909123456',
      email: 'lienhe@phumy.vn',
      address: '92 Nguyễn Hữu Cảnh',
      is_active: true,
      created_at: new Date(),
    };

    vi.spyOn(prisma.supplier, 'findUnique').mockResolvedValue(mockSupplier as any);
    const updateSpy = vi.spyOn(prisma.supplier, 'update').mockResolvedValue({
      ...mockSupplier,
      is_active: false,
    } as any);

    const result = await service.toggleSupplier(5);

    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { is_active: false },
    });
    expect(result.isActive).toBe(false);
    expect(result.supplier.isActive).toBe(false);
  });

  it("[AT-UT-307][UC-51] TOGGLE-SUP-02: Hợp tác lại chuyển is_active = true", async () => {
    const mockSupplier = {
      id: 5,
      code: 'NCC-005',
      name: 'Kho vật tư ô tô Phú Mỹ',
      is_active: false,
      created_at: new Date(),
    };

    vi.spyOn(prisma.supplier, 'findUnique').mockResolvedValue(mockSupplier as any);
    vi.spyOn(prisma.supplier, 'update').mockResolvedValue({
      ...mockSupplier,
      is_active: true,
    } as any);

    const result = await service.toggleSupplier(5);

    expect(result.isActive).toBe(true);
    expect(result.supplier.isActive).toBe(true);
  });

  it("[AT-UT-308][UC-51] RECEIPT-SUP-01: Từ chối lập phiếu nhập kho mới với nhà cung cấp đã ngừng hợp tác", async () => {
    vi.spyOn(prisma.supplier, 'findUnique').mockResolvedValue({
      id: 5,
      is_active: false,
    } as any);

    await expect(
      service.createReceipt(
        {
          supplierId: 5,
          receiptType: 'PURCHASE',
          status: 'POSTED',
          receivedDate: new Date().toISOString(),
          taxRate: 0,
          items: [{ itemId: 1, quantity: 2, unitCost: 100000, discountRate: 0 }],
        },
        1
      )
    ).rejects.toThrow('Nhà cung cấp này đã ngừng hợp tác, không thể lập phiếu nhập kho mới.');
  });

  it("[AT-UT-309][UC-51] DEL-SUP-01: Xóa nhà cung cấp thành công khi chưa có phiếu nhập kho liên kết", async () => {
    const mockSupplier = {
      id: 9,
      code: 'NCC-009',
      name: 'NCC Nháp',
      _count: { receipts: 0 },
    };

    vi.spyOn(prisma.supplier, 'findUnique').mockResolvedValue(mockSupplier as any);
    const deleteSpy = vi.spyOn(prisma.supplier, 'delete').mockResolvedValue(mockSupplier as any);

    const result = await service.deleteSupplier(9);

    expect(deleteSpy).toHaveBeenCalledWith({ where: { id: 9 } });
    expect(result).toEqual({ deleted: true });
  });

  it("[AT-UT-310][UC-51] DEL-SUP-02: Từ chối xóa nhà cung cấp khi đã có phiếu nhập kho liên kết", async () => {
    const mockSupplier = {
      id: 10,
      code: 'NCC-010',
      name: 'NCC Đã Nhập',
      _count: { receipts: 3 },
    };

    vi.spyOn(prisma.supplier, 'findUnique').mockResolvedValue(mockSupplier as any);
    const deleteSpy = vi.spyOn(prisma.supplier, 'delete').mockResolvedValue(mockSupplier as any);

    await expect(service.deleteSupplier(10)).rejects.toThrow(
      'Không thể xóa nhà cung cấp "NCC Đã Nhập" vì đã có 3 phiếu nhập kho liên kết'
    );
    expect(deleteSpy).not.toHaveBeenCalled();
  });
});

// ============================================================================
// Phase 1: UC-45, UC-47, UC-49 (PartCategory Create/Update & InventoryItem Create)
// ============================================================================
describe('InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it("[AT-UT-311][UC-45] CAT-CRT-01: Tạo mới PartCategory thành công với code, name, itemType, uomId", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(null);
    const createSpy = vi.spyOn(prisma.partCategory, 'create').mockResolvedValue({
      id: 11,
      code: 'PC-OIL-01',
      name: 'Dầu nhớt tổng hợp',
      item_type: 'CHEMICAL',
      uom_id: 2,
      description: 'Nhớt 5W30',
      is_active: true,
      uom: { id: 2, name: 'Lít' },
      created_at: new Date(),
    } as any);

    const res = await service.createCategory({
      code: 'PC-OIL-01',
      name: 'Dầu nhớt tổng hợp',
      itemType: 'CHEMICAL',
      uomId: 2,
      description: 'Nhớt 5W30',
    });

    expect(createSpy).toHaveBeenCalled();
    expect(res.code).toBe('PC-OIL-01');
    expect(res.isActive).toBe(true);
  });

  it("[AT-UT-312][UC-45] CAT-CRT-02: Chặn tạo PartCategory khi trùng mã code", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue({ id: 1, code: 'PC-OIL-01' } as any);

    await expect(
      service.createCategory({ code: 'PC-OIL-01', name: 'Trùng mã', itemType: 'PART', uomId: 1 })
    ).rejects.toThrow('Mã danh mục đã tồn tại');
  });

  it("[AT-UT-313][UC-47] CAT-UPD-01: Cập nhật PartCategory thành công và trả đúng dữ liệu mới", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique')
      .mockResolvedValueOnce({ id: 11, code: 'PC-OIL-01', name: 'Cũ' } as any)
      .mockResolvedValueOnce(null);
    vi.spyOn(prisma.partCategory, 'update').mockResolvedValue({
      id: 11,
      code: 'PC-OIL-02',
      name: 'Dầu nhớt cao cấp',
      item_type: 'CHEMICAL',
      uom_id: 2,
      is_active: true,
      uom: { id: 2, name: 'Lít' },
      created_at: new Date(),
    } as any);

    const res = await service.updateCategory(11, { code: 'PC-OIL-02', name: 'Dầu nhớt cao cấp' });
    expect(res.code).toBe('PC-OIL-02');
    expect(res.name).toBe('Dầu nhớt cao cấp');
  });

  it("[AT-UT-314][UC-47] CAT-UPD-02: Ném lỗi khi cập nhật PartCategory không tồn tại hoặc trùng code khác", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValueOnce(null);
    await expect(service.updateCategory(999, { name: 'X' })).rejects.toThrow('Không tìm thấy danh mục phụ tùng');

    vi.spyOn(prisma.partCategory, 'findUnique')
      .mockResolvedValueOnce({ id: 11, code: 'PC-OIL-01' } as any)
      .mockResolvedValueOnce({ id: 12, code: 'PC-DUP' } as any);
    await expect(service.updateCategory(11, { code: 'PC-DUP' })).rejects.toThrow('Mã danh mục đã tồn tại');
  });

  it("[AT-UT-315][UC-49] ITEM-CRT-01: Tự động sinh mã SKU duy nhất (bỏ qua mã đã tồn tại) và khởi tạo onHand=0, averageCost=0", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue({ id: 5, code: 'PC-LOC' } as any);
    vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue({ id: 3, catalog_type: 'BRAND' } as any);
    vi.spyOn(prisma.inventoryItem, 'count').mockResolvedValue(0);
    vi.spyOn(prisma.inventoryItem, 'findUnique')
      .mockResolvedValueOnce({ id: 99, sku: 'VT-LOC-A' } as any)
      .mockResolvedValueOnce(null);
    const createSpy = vi.spyOn(prisma.inventoryItem, 'create').mockResolvedValue({
      id: 100,
      sku: 'VT-LOC-B',
      part_category_id: 5,
      brand_id: 3,
      selling_price: 180000,
      average_cost: 0,
      on_hand: 0,
      reorder_level: 5,
      warranty_months: 6,
      is_active: true,
      part_category: { id: 5, code: 'PC-LOC', name: 'Lọc nhớt', item_type: 'PART', uom: { id: 1, name: 'Cái' } },
      brand: { id: 3, name: 'Denso' },
      created_at: new Date(),
    } as any);

    const item = await service.createItem({ partCategoryId: 5, brandId: 3, sellingPrice: 180000, reorderLevel: 5, warrantyMonths: 6 });
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ sku: 'VT-LOC-B', selling_price: 180000, reorder_level: 5 }),
      })
    );
    expect(item.onHand).toBe(0);
    expect(item.averageCost).toBe(0);
  });

  it("[AT-UT-316][UC-49] ITEM-CRT-02: Chặn trùng SKU khi nhập tay mã SKU đã tồn tại", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue({ id: 5, code: 'PC-LOC' } as any);
    vi.spyOn(prisma.inventoryItem, 'findUnique').mockResolvedValue({ id: 1, sku: 'VT-CUSTOM-01' } as any);

    await expect(
      service.createItem({ sku: 'VT-CUSTOM-01', partCategoryId: 5, sellingPrice: 120000 })
    ).rejects.toThrow('Mã SKU đã tồn tại');
  });

  it("[AT-UT-317][UC-49] ITEM-CRT-03: Chặn giá bán <= 0 (0 hoặc số âm) ở cả DTO createInventoryItemSchema và Service", async () => {
    const zeroDto = createInventoryItemSchema.validate({ partCategoryId: 5, sellingPrice: 0 });
    expect(zeroDto.error?.message).toContain('lớn hơn 0');

    const negDto = createInventoryItemSchema.validate({ partCategoryId: 5, sellingPrice: -10000 });
    expect(negDto.error?.message).toContain('lớn hơn 0');

    await expect(service.createItem({ partCategoryId: 5, sellingPrice: 0 })).rejects.toThrow('Giá bán phải lớn hơn 0');
    await expect(service.createItem({ partCategoryId: 5, sellingPrice: -500 })).rejects.toThrow('Giá bán phải lớn hơn 0');
  });

  it("[AT-UT-318][UC-49] ITEM-CRT-04: Chấp nhận reorderLevel = 0 (biên hợp lệ) và chặn reorderLevel < 0 hoặc số thập phân", async () => {
    const validZero = createInventoryItemSchema.validate({ partCategoryId: 5, sellingPrice: 150000, reorderLevel: 0 });
    expect(validZero.error).toBeUndefined();

    const negReorder = createInventoryItemSchema.validate({ partCategoryId: 5, sellingPrice: 150000, reorderLevel: -1 });
    expect(negReorder.error?.message).toContain('không được nhỏ hơn 0');

    const decimalReorder = createInventoryItemSchema.validate({ partCategoryId: 5, sellingPrice: 150000, reorderLevel: 2.5 });
    expect(decimalReorder.error?.message).toContain('số nguyên');

    await expect(
      service.createItem({ partCategoryId: 5, sellingPrice: 150000, reorderLevel: -1 })
    ).rejects.toThrow('Mức tồn tối thiểu không được nhỏ hơn 0');
  });

  it("[AT-UT-319][UC-49] ITEM-CRT-05: Chặn tạo phụ tùng khi PartCategory không tồn tại", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue(null);
    await expect(service.createItem({ partCategoryId: 999, sellingPrice: 150000 })).rejects.toThrow(
      'Không tìm thấy danh mục phụ tùng'
    );
  });

  it("[AT-UT-320][UC-49] ITEM-CRT-06: Chặn tạo phụ tùng khi Brand không tồn tại hoặc không thuộc catalog BRAND", async () => {
    vi.spyOn(prisma.partCategory, 'findUnique').mockResolvedValue({ id: 5, code: 'PC-LOC' } as any);
    vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue(null);

    await expect(
      service.createItem({ partCategoryId: 5, brandId: 8, sellingPrice: 150000 })
    ).rejects.toThrow('Không tìm thấy thương hiệu');
  });
});

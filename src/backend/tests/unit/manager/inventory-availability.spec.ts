import { describe, it, expect, vi, beforeEach } from 'vitest';

import { InventoryService } from '../../../src/services/inventory.service';

// Mock from tests/unit/inventory/inventory-availability.spec.ts
vi.mock('../../../src/utils/prisma', () => ({
  default: prismaMock,
}));

// ============================================================================
// Merged from: tests/unit/inventory/inventory-availability.spec.ts
// ============================================================================
const { prismaMock } = vi.hoisted(() => {
  const mock: any = {
    inventoryItem: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    jobPart: {
      groupBy: vi.fn(),
    },
    workOrder: {
      findUnique: vi.fn(),
    },
    $queryRaw: vi.fn(),
  };
  return { prismaMock: mock };
});



describe('InventoryService - Available Stock (available = onHand - reserved)', () => {
  let inventoryService: InventoryService;

  beforeEach(() => {
    vi.clearAllMocks();
    inventoryService = new InventoryService();
  });

  it("[AT-UT-283][UC-50] tính reserved từ JobPart RESERVED và trả về available = Math.max(0, onHand - reserved) trong getItems", async () => {
    prismaMock.inventoryItem.findMany.mockResolvedValue([
      {
        id: 1,
        sku: 'BOM-NUOC-01',
        part_category_id: 10,
        part_category: { id: 10, code: 'PC-10', name: 'Bơm nước làm mát', item_type: 'PART', uom: { id: 1, name: 'Cái' } },
        brand: { id: 2, name: 'Toyota' },
        selling_price: 850000,
        average_cost: 600000,
        on_hand: 3,
        reorder_level: 2,
        warranty_months: 6,
        is_active: true,
        created_at: new Date(),
      },
      {
        id: 2,
        sku: 'LOC-GIO-01',
        part_category_id: 11,
        part_category: { id: 11, code: 'PC-11', name: 'Lọc gió', item_type: 'PART', uom: { id: 1, name: 'Cái' } },
        brand: { id: 3, name: 'Denso' },
        selling_price: 250000,
        average_cost: 150000,
        on_hand: 0,
        reorder_level: 1,
        warranty_months: 6,
        is_active: true,
        created_at: new Date(),
      },
    ]);
    prismaMock.inventoryItem.count.mockResolvedValue(2);
    prismaMock.$queryRaw.mockResolvedValue([{ total_skus: 2, low_stock_count: 1, total_value: 1800000 }]);
    prismaMock.jobPart.groupBy.mockResolvedValue([
      { item_id: 1, _sum: { planned_quantity: 3 } }, // Toàn bộ 3 cái đang giữ chỗ cho phiếu khác => available = 0
    ]);

    const res = await inventoryService.getItems();

    expect(res.items).toHaveLength(2);
    expect(res.items[0]).toMatchObject({
      id: 1,
      sku: 'BOM-NUOC-01',
      onHand: 3,
      reserved: 3,
      available: 0,
    });
    expect(res.items[1]).toMatchObject({
      id: 2,
      sku: 'LOC-GIO-01',
      onHand: 0,
      reserved: 0,
      available: 0,
    });
  });

  it("[AT-UT-284][UC-50] getItemById trả về đúng available = onHand - reserved và không bị âm nếu reserved > onHand", async () => {
    prismaMock.inventoryItem.findUnique.mockResolvedValue({
      id: 5,
      sku: 'TEST-05',
      part_category_id: 12,
      part_category: { id: 12, code: 'PC-12', name: 'Má phanh', item_type: 'PART', uom: { id: 1, name: 'Bộ' } },
      brand: null,
      selling_price: 500000,
      average_cost: 300000,
      on_hand: 2,
      reorder_level: 1,
      warranty_months: 6,
      is_active: true,
      created_at: new Date(),
    });
    prismaMock.jobPart.groupBy.mockResolvedValue([
      { item_id: 5, _sum: { planned_quantity: 4 } },
    ]);

    const item = await inventoryService.getItemById(5);
    expect(item?.onHand).toBe(2);
    expect(item?.reserved).toBe(4);
    expect(item?.available).toBe(0);
  });
});

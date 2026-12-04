import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../../../src/services/inventory.service';

describe('InventoryService - Goods Receipt Unit Cost Validation', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GR-COST-01: Từ chối phiếu nhập PURCHASE khi đơn giá <= 0', async () => {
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

  it('GR-COST-02: Từ chối phiếu nhập OPENING_STOCK khi đơn giá < 0', async () => {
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

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../../../src/services/inventory.service';
import prisma from '../../../src/utils/prisma';
import { auditLogService } from '../../../src/services/audit-log.service';

describe('InventoryService - Supplier Toggle & Inactive Guard', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(auditLogService, 'recordSafe').mockResolvedValue(undefined as any);
  });

  it('TOGGLE-SUP-01: Ngừng hợp tác chuyển is_active = false', async () => {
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

  it('TOGGLE-SUP-02: Hợp tác lại chuyển is_active = true', async () => {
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

  it('RECEIPT-SUP-01: Từ chối lập phiếu nhập kho mới với nhà cung cấp đã ngừng hợp tác', async () => {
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

  it('DEL-SUP-01: Xóa nhà cung cấp thành công khi chưa có phiếu nhập kho liên kết', async () => {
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

  it('DEL-SUP-02: Từ chối xóa nhà cung cấp khi đã có phiếu nhập kho liên kết', async () => {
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

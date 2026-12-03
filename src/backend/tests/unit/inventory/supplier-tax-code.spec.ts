import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InventoryService } from '../../../src/services/inventory.service';
import prisma from '../../../src/utils/prisma';

describe('InventoryService - Supplier Unique TaxCode Validation', () => {
  const service = new InventoryService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('SUP-TAX-01: Từ chối tạo nhà cung cấp khi mã số thuế đã tồn tại ở nhà cung cấp khác', async () => {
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

  it('SUP-TAX-02: Từ chối cập nhật nhà cung cấp khi mã số thuế trùng với nhà cung cấp khác', async () => {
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

  it('SUP-TAX-03: Cho phép tạo nhà cung cấp khi để trống mã số thuế (null)', async () => {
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

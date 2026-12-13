import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';

vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: vi.fn() },
    partCategory: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    inventoryItem: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    systemCatalog: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    supplier: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    goodsReceipt: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    goodsReceiptItem: {
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    stockMovement: {
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
    },
    job: { findMany: vi.fn() },
    jobPart: { count: vi.fn() },
    jobTemplatePart: { count: vi.fn() },
    stockAdjustment: { count: vi.fn() },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
    notification: { create: vi.fn().mockResolvedValue({}), createMany: vi.fn().mockResolvedValue({ count: 0 }) },
    $transaction: vi.fn(),
  },
}));

vi.mock('../../../src/services/notification.service', () => ({
  notificationService: {
    sendInApp: vi.fn().mockResolvedValue(undefined),
    sendInAppToRoles: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53)', () => {
  const managerToken = generateToken({
    id: 10,
    email: 'manager@autocare.vn',
    fullName: 'Quản lý Xưởng',
    roles: ['MANAGER'],
  });
  const saToken = generateToken({
    id: 20,
    email: 'advisor@autocare.vn',
    fullName: 'Cố vấn Dịch vụ',
    roles: ['SA'],
  });
  const customerToken = generateToken({
    id: 30,
    email: 'customer@gmail.com',
    fullName: 'Khách hàng A',
    roles: ['CUSTOMER'],
  });

  const mockAuthUser = (id: number, roleName: string) => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id,
      is_active: true,
      roles: [{ role: { name: roleName } }],
    });
  };

  beforeEach(() => {
    vi.resetAllMocks();
    (prisma.auditLog.create as any).mockResolvedValue({});
    (prisma.notification.create as any).mockResolvedValue({});
    (prisma.notification.createMany as any).mockResolvedValue({ count: 0 });
  });

  it("[AT-API-132][UC-45,UC-46] INV-API-01: Chặn truy cập danh mục và vật tư khi không có JWT token (401)", async () => {
    const res = await request(app).get('/api/part-categories');
    expect(res.status).toBe(401);
  });

  it("[AT-API-133][UC-45,UC-46,UC-50] INV-API-02: Cho phép SA xem danh mục và tồn kho phụ tùng ở chế độ chỉ đọc (200)", async () => {
    mockAuthUser(20, 'SA');
    (prisma.partCategory.findMany as any).mockResolvedValue([
      {
        id: 1,
        code: 'LOC',
        name: 'Lọc nhớt',
        item_type: 'PART',
        uom_id: 5,
        uom: { id: 5, name: 'Cái' },
        description: null,
        is_active: true,
        _count: { inventory_items: 2 },
        created_at: new Date(),
      },
    ]);
    (prisma.partCategory.count as any).mockResolvedValue(1);

    const catRes = await request(app)
      .get('/api/part-categories')
      .set('Authorization', `Bearer ${saToken}`);

    expect(catRes.status).toBe(200);
    expect(catRes.body.success).toBe(true);
    expect(catRes.body.data.categories).toHaveLength(1);
    expect(catRes.body.data.categories[0].code).toBe('LOC');
  });

  it("[AT-API-134][UC-45,UC-53] INV-API-03: Chặn SA và CUSTOMER thực hiện thao tác ghi kho, NCC và nhập kho (403)", async () => {
    mockAuthUser(20, 'SA');
    const saPostCat = await request(app)
      .post('/api/part-categories')
      .set('Authorization', `Bearer ${saToken}`)
      .send({ code: 'BUGI', name: 'Bugi', itemType: 'PART', uomId: 5 });
    expect(saPostCat.status).toBe(403);

    mockAuthUser(20, 'SA');
    const saSuppliers = await request(app)
      .get('/api/inventory/suppliers')
      .set('Authorization', `Bearer ${saToken}`);
    expect(saSuppliers.status).toBe(403);

    mockAuthUser(30, 'CUSTOMER');
    const custReceipts = await request(app)
      .get('/api/inventory/receipts')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custReceipts.status).toBe(403);
  });

  it("[AT-API-135][UC-45] INV-API-04: MANAGER tạo mới danh mục phụ tùng (UC-45) và bị từ chối khi trùng mã (400)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.partCategory.findUnique as any).mockResolvedValueOnce(null);
    (prisma.partCategory.create as any).mockResolvedValueOnce({
      id: 11,
      code: 'LOC_GIO',
      name: 'Lọc gió động cơ',
      item_type: 'PART',
      uom_id: 5,
      uom: { id: 5, name: 'Cái' },
      description: 'Lọc gió chính hãng',
      is_active: true,
      created_at: new Date(),
    });

    const createRes = await request(app)
      .post('/api/part-categories')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        code: 'LOC_GIO',
        name: 'Lọc gió động cơ',
        itemType: 'PART',
        uomId: 5,
        description: 'Lọc gió chính hãng',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.code).toBe('LOC_GIO');

    mockAuthUser(10, 'MANAGER');
    (prisma.partCategory.findUnique as any).mockResolvedValueOnce({ id: 11, code: 'LOC_GIO' });
    const dupRes = await request(app)
      .post('/api/part-categories')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        code: 'LOC_GIO',
        name: 'Lọc gió',
        itemType: 'PART',
        uomId: 5,
      });

    expect(dupRes.status).toBe(400);
    expect(dupRes.body.message).toContain('Mã danh mục đã tồn tại');
  });

  it("[AT-API-136][UC-46] INV-API-05: MANAGER cập nhật, chuyển trạng thái và bị chặn xóa danh mục đang có biến thể (UC-46)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.partCategory.findUnique as any).mockResolvedValueOnce({ id: 11, code: 'LOC_GIO', name: 'Old' });
    (prisma.partCategory.update as any).mockResolvedValueOnce({
      id: 11,
      code: 'LOC_GIO',
      name: 'Lọc gió điều hòa',
      item_type: 'PART',
      uom_id: 5,
      uom: { id: 5, name: 'Cái' },
      description: null,
      is_active: true,
      created_at: new Date(),
    });

    const putRes = await request(app)
      .put('/api/part-categories/11')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Lọc gió điều hòa' });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.name).toBe('Lọc gió điều hòa');

    mockAuthUser(10, 'MANAGER');
    (prisma.partCategory.findUnique as any).mockResolvedValueOnce({ id: 11, code: 'LOC_GIO', is_active: true });
    (prisma.partCategory.update as any).mockResolvedValueOnce({
      id: 11,
      code: 'LOC_GIO',
      name: 'Lọc gió điều hòa',
      item_type: 'PART',
      uom_id: 5,
      uom: { id: 5, name: 'Cái' },
      is_active: false,
      created_at: new Date(),
    });

    const toggleRes = await request(app)
      .patch('/api/part-categories/11/toggle')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.data.isActive).toBe(false);

    mockAuthUser(10, 'MANAGER');
    (prisma.partCategory.findUnique as any).mockResolvedValueOnce({
      id: 11,
      name: 'Lọc gió điều hòa',
      _count: { inventory_items: 3 },
    });
    const delRes = await request(app)
      .delete('/api/part-categories/11')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(delRes.status).toBe(400);
  });

  it("[AT-API-137][UC-47] INV-API-06: POST /api/inventory-items validate DTO sellingPrice > 0 và tạo SKU mới (UC-47)", async () => {
    mockAuthUser(10, 'MANAGER');
    const badPriceRes = await request(app)
      .post('/api/inventory-items')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        sku: 'BOSCH-001',
        partCategoryId: 1,
        brandId: 2,
        sellingPrice: 0,
        reorderLevel: 5,
      });
    expect(badPriceRes.status).toBe(400);

    mockAuthUser(10, 'MANAGER');
    (prisma.inventoryItem.findUnique as any).mockResolvedValueOnce(null);
    (prisma.partCategory.findUnique as any).mockResolvedValueOnce({ id: 1, code: 'LOC', name: 'Lọc nhớt', is_active: true });
    vi.spyOn(prisma.systemCatalog, 'findFirst').mockResolvedValue({ id: 2, name: 'Bosch', catalog_type: 'BRAND' } as any);
    (prisma.inventoryItem.create as any).mockResolvedValueOnce({
      id: 101,
      sku: 'BOSCH-001',
      part_category_id: 1,
      part_category: { id: 1, code: 'LOC', name: 'Lọc nhớt', item_type: 'PART', is_active: true, uom_id: 5, uom: { id: 5, name: 'Cái' } },
      brand_id: 2,
      brand: { id: 2, name: 'Bosch' },
      selling_price: 250000,
      average_cost: 0,
      on_hand: 0,
      reorder_level: 5,
      warranty_months: 6,
      is_active: true,
      created_at: new Date(),
    });

    const okRes = await request(app)
      .post('/api/inventory-items')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        sku: 'BOSCH-001',
        partCategoryId: 1,
        brandId: 2,
        sellingPrice: 250000,
        reorderLevel: 5,
        warrantyMonths: 6,
      });

    expect(okRes.status, JSON.stringify(okRes.body)).toBe(201);
    expect(okRes.body.data.sku).toBe('BOSCH-001');
    expect(okRes.body.data.sellingPrice).toBe(250000);
  });

  it("[AT-API-138][UC-48] INV-API-07: Chặn xóa biến thể SKU khi đã có phát sinh biến động kho (UC-48)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.inventoryItem.findUnique as any).mockResolvedValueOnce({ id: 101, sku: 'BOSCH-001' });
    (prisma.jobPart.count as any).mockResolvedValueOnce(0);
    (prisma.goodsReceiptItem.count as any).mockResolvedValueOnce(1);
    (prisma.jobTemplatePart.count as any).mockResolvedValueOnce(0);
    (prisma.stockMovement.count as any).mockResolvedValueOnce(2);
    (prisma.stockAdjustment.count as any).mockResolvedValueOnce(0);

    const res = await request(app)
      .delete('/api/inventory-items/101')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('Không thể xóa phụ tùng');
  });

  it("[AT-API-139][UC-49] INV-API-08: GET /api/inventory-items/:id/movements trả về thẻ kho kèm mã phiếu nhập/công việc (UC-49)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.inventoryItem.findUnique as any).mockResolvedValueOnce({
      id: 101,
      sku: 'BOSCH-001',
      part_category_id: 1,
      part_category: { id: 1, code: 'LOC', name: 'Lọc nhớt', item_type: 'PART', is_active: true, uom_id: 5, uom: { id: 5, name: 'Cái' } },
      brand_id: 2,
      brand: { id: 2, name: 'Bosch' },
      selling_price: 250000,
      average_cost: 150000,
      on_hand: 8,
      reorder_level: 5,
      warranty_months: 6,
      is_active: true,
      created_at: new Date(),
    });
    (prisma.stockMovement.findMany as any).mockResolvedValueOnce([
      {
        id: 1,
        item_id: 101,
        movement_type: 'RECEIPT',
        reference_type: 'GOODS_RECEIPT',
        reference_id: 55,
        quantity: 10,
        unit_cost: 150000,
        balance_after: 10,
        notes: 'Nhập đầu kỳ',
        created_by: { id: 10, full_name: 'Quản lý Xưởng' },
        job: null,
        created_at: new Date(),
      },
      {
        id: 2,
        item_id: 101,
        movement_type: 'ISSUE',
        reference_type: 'JOB',
        reference_id: 77,
        quantity: -2,
        unit_cost: 150000,
        balance_after: 8,
        notes: null,
        created_by: { id: 20, full_name: 'KTV A' },
        job: { id: 77, name: 'Thay lọc nhớt', wo_service: { work_order: { id: 5, wo_number: 'WO-2026-005' } } },
        created_at: new Date(),
      },
    ]);
    (prisma.stockMovement.count as any).mockResolvedValueOnce(2);
    (prisma.goodsReceipt.findMany as any).mockResolvedValueOnce([
      { id: 55, receipt_number: 'GR-20261201-001' },
    ]);

    const res = await request(app)
      .get('/api/inventory-items/101/movements')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.movements).toHaveLength(2);
    expect(res.body.data.movements[0].referenceCode).toBe('GR-20261201-001');
    expect(res.body.data.movements[1].referenceCode).toBe('WO-2026-005');
  });

  it("[AT-API-140][UC-50] INV-API-09: Tạo mới nhà cung cấp (201) và chặn trùng Mã số thuế (400) (UC-50)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.supplier.count as any).mockResolvedValueOnce(6);
    (prisma.supplier.findFirst as any).mockResolvedValueOnce(null);
    (prisma.supplier.create as any).mockResolvedValueOnce({
      id: 7,
      code: 'NCC-007',
      name: 'Kho phụ tùng Đại Nam',
      tax_code: '0313344556',
      contact_person: 'Anh Nam',
      phone: '02838789012',
      email: null,
      address: 'TP.HCM',
      is_active: true,
      created_at: new Date(),
    });

    const createRes = await request(app)
      .post('/api/inventory/suppliers')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Kho phụ tùng Đại Nam',
        taxCode: '0313344556',
        phone: '02838789012',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.code).toBe('NCC-007');

    mockAuthUser(10, 'MANAGER');
    (prisma.supplier.count as any).mockResolvedValueOnce(7);
    (prisma.supplier.findFirst as any).mockResolvedValueOnce({ id: 7 });

    const dupTaxRes = await request(app)
      .post('/api/inventory/suppliers')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Nhà cung cấp trùng MST',
        taxCode: '0313344556',
      });

    expect(dupTaxRes.status).toBe(400);
    expect(dupTaxRes.body.message).toContain('Mã số thuế');
  });

  it("[AT-API-141][UC-50] INV-API-10: Chặn xóa nhà cung cấp đã có phiếu nhập kho liên kết (400) (UC-50)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.supplier.findUnique as any).mockResolvedValueOnce({
      id: 7,
      code: 'NCC-007',
      name: 'Kho phụ tùng Đại Nam',
      _count: { receipts: 4 },
    });

    const delRes = await request(app)
      .delete('/api/inventory/suppliers/7')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(delRes.status).toBe(400);
    expect(delRes.body.message).toContain('Không thể xóa nhà cung cấp');
  });

  it("[AT-API-142][UC-51] INV-API-11: Lập phiếu nhập kho ở trạng thái DRAFT không làm thay đổi tồn kho thực tế (UC-51)", async () => {
    mockAuthUser(10, 'MANAGER');
    (prisma.supplier.findUnique as any).mockResolvedValueOnce({ id: 7, is_active: true });

    const txMock = {
      goodsReceipt: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockResolvedValue({ id: 90, receipt_number: 'GR-20261209-001', receipt_type: 'PURCHASE', status: 'DRAFT', grand_total: 4320000 }),
        findUnique: vi.fn().mockResolvedValue({
          id: 90,
          receipt_number: 'GR-20261209-001',
          supplier_id: 7,
          supplier: { id: 7, code: 'NCC-007', name: 'Đại Nam' },
          receipt_type: 'PURCHASE',
          status: 'DRAFT',
          received_date: new Date('2026-12-09'),
          subtotal: 4000000,
          discount_amount: 0,
          tax_rate: 8,
          tax_amount: 320000,
          grand_total: 4320000,
          created_by_id: 10,
          created_by: { id: 10, full_name: 'Quản lý Xưởng' },
          items: [],
          created_at: new Date(),
        }),
      },
      inventoryItem: {
        findUnique: vi.fn().mockResolvedValue({ id: 101, on_hand: 20, average_cost: 200000 }),
        update: vi.fn(),
      },
      goodsReceiptItem: { create: vi.fn().mockResolvedValue({}) },
      stockMovement: { create: vi.fn() },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) => cb(txMock));

    const res = await request(app)
      .post('/api/inventory/receipts')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        supplierId: 7,
        receiptType: 'PURCHASE',
        status: 'DRAFT',
        receivedDate: '2026-12-09',
        taxRate: 8,
        items: [{ itemId: 101, quantity: 10, unitCost: 400000, discountRate: 0 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('DRAFT');
    expect(txMock.inventoryItem.update).not.toHaveBeenCalled();
    expect(txMock.stockMovement.create).not.toHaveBeenCalled();
  });

  it("[AT-API-143][UC-52] INV-API-12: Ghi sổ phiếu nhập DRAFT -> POSTED tính lại giá vốn bình quân CT-INV01 và tăng tồn kho (UC-52)", async () => {
    mockAuthUser(10, 'MANAGER');
    const txInventoryUpdate = vi.fn().mockResolvedValue({});
    const txMovementCreate = vi.fn().mockResolvedValue({});

    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        goodsReceipt: {
          findUnique: vi.fn().mockResolvedValue({
            id: 90,
            receipt_number: 'GR-20261209-001',
            receipt_type: 'PURCHASE',
            status: 'DRAFT',
            notes: 'Nhập bổ sung',
            items: [{ id: 1, item_id: 101, quantity: 10, unit_cost: 400000, discount_rate: 0 }],
          }),
          update: vi.fn().mockResolvedValue({
            id: 90,
            receipt_number: 'GR-20261209-001',
            supplier_id: 7,
            supplier: { id: 7, code: 'NCC-007', name: 'Đại Nam' },
            receipt_type: 'PURCHASE',
            status: 'POSTED',
            received_date: new Date('2026-12-09'),
            subtotal: 4000000,
            discount_amount: 0,
            tax_rate: 8,
            tax_amount: 320000,
            grand_total: 4320000,
            created_by_id: 10,
            created_by: { id: 10, full_name: 'Quản lý Xưởng' },
            items: [],
            created_at: new Date(),
          }),
        },
        inventoryItem: {
          findUnique: vi.fn().mockResolvedValue({ id: 101, on_hand: 20, average_cost: 200000 }),
          update: txInventoryUpdate,
        },
        goodsReceiptItem: { update: vi.fn().mockResolvedValue({}) },
        stockMovement: { create: txMovementCreate },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    );

    const res = await request(app)
      .post('/api/inventory/receipts/90/post')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('POSTED');
    expect(txInventoryUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 101 },
        data: expect.objectContaining({
          on_hand: 30,
          average_cost: (20 * 200000 + 10 * 400000) / 30,
        }),
      })
    );
    expect(txMovementCreate).toHaveBeenCalledTimes(1);
  });

  it("[AT-API-144][UC-51] INV-API-13: Từ chối lập phiếu PURCHASE thiếu nhà cung cấp hoặc NCC đã ngừng hợp tác (400) (UC-51)", async () => {
    mockAuthUser(10, 'MANAGER');
    const missingSupplierRes = await request(app)
      .post('/api/inventory/receipts')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        receiptType: 'PURCHASE',
        receivedDate: '2026-12-09',
        items: [{ itemId: 101, quantity: 5, unitCost: 100000 }],
      });
    expect(missingSupplierRes.status).toBe(400);
    expect(missingSupplierRes.body.message).toContain('Nhà cung cấp');

    mockAuthUser(10, 'MANAGER');
    (prisma.supplier.findUnique as any).mockResolvedValueOnce({ id: 8, is_active: false });
    const inactiveSupplierRes = await request(app)
      .post('/api/inventory/receipts')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        supplierId: 8,
        receiptType: 'PURCHASE',
        receivedDate: '2026-12-09',
        items: [{ itemId: 101, quantity: 5, unitCost: 100000 }],
      });
    expect(inactiveSupplierRes.status).toBe(400);
    expect(inactiveSupplierRes.body.message).toContain('ngừng hợp tác');
  });

  it("[AT-API-145][UC-53] INV-API-14: Hủy phiếu POSTED thất bại khi lý do < 3 ký tự hoặc thiếu tồn hoàn; thành công khi hợp lệ (UC-53)", async () => {
    mockAuthUser(10, 'MANAGER');
    const shortReasonRes = await request(app)
      .post('/api/inventory/receipts/90/cancel')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ cancelReason: 'ab' });
    expect(shortReasonRes.status).toBe(400);

    // Chặn hủy do tồn kho hiện tại nhỏ hơn số lượng trên phiếu đã ghi sổ
    mockAuthUser(10, 'MANAGER');
    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        goodsReceipt: {
          findUnique: vi.fn().mockResolvedValue({
            id: 90,
            receipt_number: 'GR-20261209-001',
            status: 'POSTED',
            items: [{ id: 1, item_id: 101, quantity: 10, unit_cost: 400000, discount_rate: 0, old_average_cost: 200000 }],
          }),
        },
        inventoryItem: {
          findUnique: vi.fn().mockResolvedValue({ id: 101, sku: 'BOSCH-001', on_hand: 4 }),
        },
      })
    );
    const shortStockRes = await request(app)
      .post('/api/inventory/receipts/90/cancel')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ cancelReason: 'Nhập nhầm đơn giá' });
    expect(shortStockRes.status).toBe(400);
    expect(shortStockRes.body.message).toContain('Không thể hủy phiếu');

    // Hủy thành công khi đủ tồn hoàn
    mockAuthUser(10, 'MANAGER');
    const txInvUpdate = vi.fn().mockResolvedValue({});
    const txMoveCreate = vi.fn().mockResolvedValue({});
    (prisma.$transaction as any).mockImplementationOnce(async (cb: any) =>
      cb({
        goodsReceipt: {
          findUnique: vi.fn().mockResolvedValue({
            id: 90,
            receipt_number: 'GR-20261209-001',
            status: 'POSTED',
            items: [{ id: 1, item_id: 101, quantity: 10, unit_cost: 400000, discount_rate: 0, old_average_cost: 200000 }],
          }),
          update: vi.fn().mockResolvedValue({
            id: 90,
            receipt_number: 'GR-20261209-001',
            supplier_id: 7,
            supplier: { id: 7, code: 'NCC-007', name: 'Đại Nam' },
            receipt_type: 'PURCHASE',
            status: 'CANCELLED',
            cancel_reason: 'Nhập nhầm số lượng',
            cancelled_at: new Date(),
            received_date: new Date('2026-12-09'),
            created_by_id: 10,
            created_by: { id: 10, full_name: 'Quản lý Xưởng' },
            items: [],
            created_at: new Date(),
          }),
        },
        inventoryItem: {
          findUnique: vi.fn().mockResolvedValue({
            id: 101,
            sku: 'BOSCH-001',
            on_hand: 30,
            average_cost: 266666.67,
            reorder_level: 5,
          }),
          update: txInvUpdate,
        },
        stockMovement: { create: txMoveCreate },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      })
    );

    const okCancelRes = await request(app)
      .post('/api/inventory/receipts/90/cancel')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ cancelReason: 'Nhập nhầm số lượng' });

    expect(okCancelRes.status).toBe(200);
    expect(okCancelRes.body.data.status).toBe('CANCELLED');
    expect(txInvUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 101 },
        data: expect.objectContaining({ on_hand: 20 }),
      })
    );
    expect(txMoveCreate).toHaveBeenCalledTimes(1);
  });
});

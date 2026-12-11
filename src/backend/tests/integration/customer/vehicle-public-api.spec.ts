import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';

vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: vi.fn() },
    serviceCategory: { findMany: vi.fn() },
    service: { findMany: vi.fn() },
    vehicle: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    appointment: { groupBy: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
    systemConfig: { findMany: vi.fn().mockResolvedValue([]), findUnique: vi.fn().mockResolvedValue(null) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  },
}));

describe('Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09)', () => {
  const customerToken = generateToken({
    id: 100,
    email: 'owner@gmail.com',
    fullName: 'Khách hàng A',
    roles: ['CUSTOMER'],
  });
  const strangerToken = generateToken({
    id: 102,
    email: 'stranger@gmail.com',
    fullName: 'Khách hàng B',
    roles: ['CUSTOMER'],
  });

  const mockCustomerAuth = (id: number, permissions: string[]) => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id,
      email: 'customer@gmail.com',
      full_name: 'Khách hàng',
      is_active: true,
      roles: [
        {
          role: {
            name: 'CUSTOMER',
            is_active: true,
            is_assignable_permissions: true,
            portal_scope: 'CUSTOMER',
            permissions: permissions.map((code) => ({ permission: { code } })),
          },
        },
      ],
    });
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (prisma.systemConfig.findMany as any).mockResolvedValue([]);
    (prisma.systemConfig.findUnique as any).mockResolvedValue(null);
    (prisma.appointment.groupBy as any).mockResolvedValue([]);
  });

  it('PUB-API-01: Các API công khai /categories, /services, /booking-config, /system-status hoạt động không cần đăng nhập (UC-01)', async () => {
    (prisma.serviceCategory.findMany as any).mockResolvedValueOnce([
      { id: 1, name: 'Bảo dưỡng định kỳ', description: 'Gói tiêu chuẩn', sort_order: 1, _count: { services: 3 } },
    ]);
    const catRes = await request(app).get('/api/public/categories');
    expect(catRes.status).toBe(200);
    expect(catRes.body.data).toHaveLength(1);

    (prisma.service.findMany as any).mockResolvedValueOnce([
      {
        id: 10,
        name: 'Thay nhớt 5000km',
        description: 'Nhớt tổng hợp',
        category: { id: 1, name: 'Bảo dưỡng định kỳ' },
        pricing_type: 'FIXED',
        fixed_price: 550000,
        size_prices: [],
      },
    ]);
    const svcRes = await request(app).get('/api/public/services?categoryId=1');
    expect(svcRes.status).toBe(200);
    expect(svcRes.body.data[0].fixedPrice).toBe(550000);

    const cfgRes = await request(app).get('/api/public/booking-config?date=2027-12-01');
    expect(cfgRes.status).toBe(200);
    expect(cfgRes.body.data.config).toBeDefined();

    const sysRes = await request(app).get('/api/public/system-status');
    expect(sysRes.status).toBe(200);
    expect(sysRes.body.data.workshop).toBeDefined();
  });

  it('PUB-API-02: POST /api/public/web-vitals validate metric (400 khi sai, 200 khi hợp lệ)', async () => {
    const badRes = await request(app)
      .post('/api/public/web-vitals')
      .send({ name: 'INVALID', value: 100 });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post('/api/public/web-vitals')
      .send({ name: 'LCP', value: 1234.5, rating: 'good', path: '/booking', app: 'customer' });
    expect(okRes.status).toBe(200);
  });

  it('VEH-API-01: GET /api/vehicles kiểm tra 401/403 và trả danh sách xe của chính khách hàng (200) (UC-08)', async () => {
    const unauth = await request(app).get('/api/vehicles');
    expect(unauth.status).toBe(401);

    mockCustomerAuth(100, []);
    const noPerm = await request(app)
      .get('/api/vehicles')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(noPerm.status).toBe(403);

    mockCustomerAuth(100, ['crm.vehicle.view']);
    (prisma.vehicle.findMany as any).mockResolvedValueOnce([
      {
        id: 50,
        license_plate: '51G-12345',
        make: 'Toyota',
        model: 'Vios',
        year: 2022,
        color: 'Trắng',
        vehicle_size: 'MEDIUM',
        status: 'ACTIVE',
        work_orders: [{ id: 12, wo_number: 'WO-2026-012', status: 'IN_PROGRESS' }],
        _count: { appointments: 1, intake_records: 1, work_orders: 1 },
        created_at: new Date(),
      },
    ]);

    const okRes = await request(app)
      .get('/api/vehicles')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(okRes.status).toBe(200);
    expect(okRes.body.data).toHaveLength(1);
    expect(okRes.body.data[0].licensePlate).toBe('51G-12345');
    expect(okRes.body.data[0].hasTransactions).toBe(true);
    expect(okRes.body.data[0].activeWorkOrder.woNumber).toBe('WO-2026-012');
  });

  it('VEH-API-02: PUT /api/vehicles/:id & PATCH /api/vehicles/:id/restore kiểm tra quyền sở hữu và cập nhật/khôi phục xe (UC-09)', async () => {
    // Stranger tries to update -> rejected
    mockCustomerAuth(102, ['crm.vehicle.update']);
    (prisma.vehicle.findUnique as any).mockResolvedValueOnce({
      id: 50,
      customer_id: 100,
      license_plate: '51G-12345',
      status: 'ACTIVE',
    });
    const forbiddenUpdate = await request(app)
      .put('/api/vehicles/50')
      .set('Authorization', `Bearer ${strangerToken}`)
      .send({ color: 'Đen' });
    expect([400, 403]).toContain(forbiddenUpdate.status);

    // Owner updates successfully -> 200
    mockCustomerAuth(100, ['crm.vehicle.update']);
    (prisma.vehicle.findUnique as any).mockResolvedValueOnce({
      id: 50,
      customer_id: 100,
      license_plate: '51G-12345',
      status: 'ACTIVE',
    });
    (prisma.vehicle.update as any).mockResolvedValueOnce({
      id: 50,
      license_plate: '51G-12345',
      make: 'Toyota',
      model: 'Vios',
      year: 2022,
      color: 'Xám',
      vehicle_size: 'MEDIUM',
      status: 'ACTIVE',
    });

    const okUpdate = await request(app)
      .put('/api/vehicles/50')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ color: 'Xám', make: 'Toyota', model: 'Vios' });
    expect(okUpdate.status).toBe(200);
    expect(okUpdate.body.data.color).toBe('Xám');

    // Owner restores INACTIVE -> ACTIVE -> 200
    mockCustomerAuth(100, ['crm.vehicle.update']);
    (prisma.vehicle.findUnique as any).mockResolvedValueOnce({
      id: 50,
      customer_id: 100,
      status: 'INACTIVE',
    });
    (prisma.vehicle.update as any).mockResolvedValueOnce({
      id: 50,
      license_plate: '51G-12345',
      make: 'Toyota',
      model: 'Vios',
      year: 2022,
      color: 'Xám',
      vehicle_size: 'MEDIUM',
      status: 'ACTIVE',
    });

    const restoreRes = await request(app)
      .patch('/api/vehicles/50/restore')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.message).toContain('kích hoạt lại');
  });
});

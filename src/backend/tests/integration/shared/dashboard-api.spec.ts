import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';

// Mock from tests/integration/dashboard-api.spec.ts
vi.mock('../../../src/utils/prisma', () => {
  return {
    __esModule: true,
    default: {
      user: {
        findUnique: vi.fn(),
        count: vi.fn(),
        groupBy: vi.fn(),
        findMany: vi.fn(),
      },
      userRole: {
        groupBy: vi.fn(),
      },
      role: {
        findMany: vi.fn(),
      },
      employee: {
        findUnique: vi.fn(),
        count: vi.fn(),
        findMany: vi.fn(),
      },
      vehicle: {
        count: vi.fn(),
      },
      service: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      serviceCategory: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      jobType: {
        count: vi.fn(),
      },
      systemCatalog: {
        count: vi.fn(),
      },
      workOrder: {
        count: vi.fn(),
        findMany: vi.fn(),
        groupBy: vi.fn(),
      },
      job: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      qcRecord: {
        groupBy: vi.fn(),
      },
      qcItem: {
        groupBy: vi.fn(),
      },
      stockAdjustment: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      jobLabour: {
        findMany: vi.fn(),
      },
      invoice: {
        aggregate: vi.fn(),
        findMany: vi.fn(),
      },
      quotation: {
        count: vi.fn(),
        groupBy: vi.fn(),
      },
      appointment: {
        count: vi.fn(),
      },
      inventoryItem: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
    },
  };
});

// ============================================================================
// Merged from: tests/integration/dashboard-api.spec.ts
// ============================================================================
describe('Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal)', () => {
  const adminToken = generateToken({
    id: 1,
    email: 'admin@carservice.vn',
    fullName: 'Quản Trị Viên',
    roles: ['ADMIN'],
  });

  const managerToken = generateToken({
    id: 2,
    email: 'manager@carservice.vn',
    fullName: 'Giám Đốc Dịch Vụ',
    roles: ['MANAGER'],
  });

  const saToken = generateToken({
    id: 3,
    email: 'advisor@carservice.vn',
    fullName: 'Cố Vấn Dịch Vụ',
    roles: ['SERVICE ADVISOR'],
  });

  const staffToken = generateToken({
    id: 4,
    email: 'tech@carservice.vn',
    fullName: 'Kỹ Thuật Viên',
    roles: ['TECHNICIAN'],
  });

  beforeEach(() => {
    vi.clearAllMocks();
    (prisma.job.findMany as any).mockResolvedValue([]);
    (prisma.qcRecord.groupBy as any).mockResolvedValue([]);
    (prisma.qcItem.groupBy as any).mockResolvedValue([]);
    (prisma.stockAdjustment.count as any).mockResolvedValue(0);
    (prisma.stockAdjustment.findMany as any).mockResolvedValue([]);
    (prisma.jobLabour.findMany as any).mockResolvedValue([]);
    (prisma.employee.findMany as any).mockResolvedValue([]);
    (prisma.user.findMany as any).mockResolvedValue([]);
    (prisma.inventoryItem.findMany as any).mockResolvedValue([]);
    (prisma.quotation.groupBy as any).mockResolvedValue([]);
  });

  describe('GET /api/dashboard/admin', () => {
    it("[AT-API-182][UC-44] DASH-01: Admin lấy dữ liệu dashboard thành công với đủ KPI, biểu đồ và audit logs", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 1,
        is_active: true,
        roles: [{ role: { name: 'ADMIN' } }],
      });

      (prisma.user.count as any).mockResolvedValueOnce(50).mockResolvedValueOnce(45);
      (prisma.employee.count as any).mockResolvedValue(20);
      (prisma.vehicle.count as any).mockResolvedValue(18);
      (prisma.service.count as any).mockResolvedValue(35);
      (prisma.serviceCategory.count as any).mockResolvedValue(8);
      (prisma.jobType.count as any).mockResolvedValue(12);

      (prisma.userRole.groupBy as any).mockResolvedValue([
        { role_id: 1, _count: { user_id: 5 } },
        { role_id: 2, _count: { user_id: 15 } },
      ]);
      (prisma.role.findMany as any).mockResolvedValue([
        { id: 1, name: 'ADMIN' },
        { id: 2, name: 'TECHNICIAN' },
      ]);
      (prisma.user.findMany as any).mockResolvedValue([
        { id: 10, full_name: 'Nguyễn Văn Mới', email: 'moi@test.vn', is_active: true, created_at: new Date() },
      ]);

      const res = await request(app)
        .get('/api/dashboard/admin?period=7days')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.portal).toBe('admin');
      expect(res.body.data.kpis).toBeDefined();
      expect(Array.isArray(res.body.data.kpis)).toBe(true);
      expect(res.body.data.charts).toBeDefined();
      expect(res.body.data.charts.rbacDistribution).toBeDefined();
      expect(res.body.data.actionableList).toBeDefined();
    });

    it.each(['today', '30days', 'this_month'] as const)(
      "[AT-API-183][UC-44] ADM-DASH-API-01: Admin lấy dữ liệu dashboard với period=%s trả 200 OK cùng KPIs, rbacDistribution và actionableList",
      async (period) => {
        (prisma.user.findUnique as any).mockResolvedValue({
          id: 1,
          is_active: true,
          roles: [{ role: { name: 'ADMIN' } }],
        });

        (prisma.user.count as any).mockResolvedValue(40);
        (prisma.employee.count as any).mockResolvedValue(15);
        (prisma.vehicle.count as any).mockResolvedValue(18);
        (prisma.service.count as any).mockResolvedValue(28);
        (prisma.serviceCategory.count as any).mockResolvedValue(6);
        (prisma.jobType.count as any).mockResolvedValue(10);

        (prisma.userRole.groupBy as any).mockResolvedValue([
          { role_id: 1, _count: { user_id: 2 } },
          { role_id: 2, _count: { user_id: 12 } },
        ]);
        (prisma.role.findMany as any).mockResolvedValue([
          { id: 1, name: 'ADMIN' },
          { id: 2, name: 'TECHNICIAN' },
        ]);
        (prisma.user.findMany as any).mockResolvedValue([
          {
            id: 21,
            full_name: 'Trần Bảo An',
            email: 'an.tran@carservice.vn',
            is_active: true,
            created_at: new Date('2026-11-12T08:00:00Z'),
          },
        ]);

        const res = await request(app)
          .get(`/api/dashboard/admin?period=${period}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.portal).toBe('admin');
        expect(res.body.data.period.key).toBe(period);
        expect(res.body.data.kpis).toHaveLength(5);
        expect(res.body.data.charts.rbacDistribution).toEqual([
          { role: 'ADMIN', label: 'Quản trị viên', count: 2 },
          { role: 'TECHNICIAN', label: 'Kỹ thuật viên', count: 12 },
        ]);
        expect(res.body.data.actionableList).toHaveLength(1);
        expect(res.body.data.actionableList[0]).toMatchObject({
          id: 21,
          title: 'Trần Bảo An',
          subtitle: 'an.tran@carservice.vn',
          status: 'ACTIVE',
        });
      }
    );
  });

  describe('GET /api/dashboard/workshop', () => {
    it("[AT-API-184][UC-44] ADM-DASH-API-02: Admin có quyền truy cập chéo GET /api/dashboard/workshop trả 200 OK", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 1,
        is_active: true,
        roles: [{ role: { name: 'ADMIN' } }],
      });

      (prisma.workOrder.findMany as any).mockResolvedValue([
        {
          id: 501,
          wo_number: 'WO-2026-501',
          status: 'IN_PROGRESS',
          created_at: new Date('2026-11-12T09:00:00Z'),
          customer: { id: 10, full_name: 'Nguyễn Minh Quân' },
          vehicle: { license_plate: '51G-777.66', make: 'Hyundai', model: 'SantaFe', year: 2023 },
          advisor: { id: 3, full_name: 'Trần Cố Vấn' },
          services: [
            {
              id: 1,
              name: 'Bảo dưỡng phanh',
              status: 'IN_PROGRESS',
              service: { name: 'Bảo dưỡng phanh' },
              jobs: [
                {
                  id: 11,
                  name: 'Thay má phanh trước',
                  status: 'IN_PROGRESS',
                  started_at: new Date(),
                  estimated_hours: 1.5,
                },
              ],
            },
          ],
        },
      ]);
      const res = await request(app)
        .get('/api/dashboard/workshop')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.kpis).toEqual({
        totalActive: 1,
        pendingApproval: 0,
        billingRequested: 0,
        overdueJobs: 0,
      });
      expect(res.body.data.workOrders).toHaveLength(1);
      expect(res.body.data.workOrders[0]).toMatchObject({
        id: 501,
        woNumber: 'WO-2026-501',
        customerName: 'Nguyễn Minh Quân',
        vehiclePlate: '51G-777.66',
      });
    });
  });

  describe('GET /api/dashboard/manager', () => {
    it("[AT-API-185][UC-44] DASH-02: Manager lấy dữ liệu dashboard thành công gồm doanh thu, thông lượng xe và SLA", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 2,
        is_active: true,
        roles: [{ role: { name: 'MANAGER' } }],
      });

      (prisma.invoice.aggregate as any).mockResolvedValue({
        _sum: { total_amount: 150000000 },
      });
      (prisma.workOrder.count as any).mockResolvedValue(18);
      (prisma.job.count as any).mockResolvedValue(2);
      (prisma.invoice.findMany as any)
        .mockResolvedValueOnce([
          { paid_at: new Date('2026-11-10T10:00:00Z'), issued_at: new Date('2026-11-10T10:00:00Z'), total_amount: 25000000 },
          { paid_at: new Date('2026-11-11T10:00:00Z'), issued_at: new Date('2026-11-11T10:00:00Z'), total_amount: 35000000 },
        ])
        .mockResolvedValueOnce([]);
      (prisma.workOrder.groupBy as any).mockResolvedValue([
        { status: 'IN_PROGRESS', _count: { id: 10 } },
        { status: 'APPROVED', _count: { id: 8 } },
        { status: 'RELEASED', _count: { id: 2 } },
        { status: 'CLOSED', _count: { id: 3 } },
      ]);
      (prisma.workOrder.findMany as any)
        .mockResolvedValueOnce(Array.from({ length: 5 }, (_, idx) => ({
          id: idx + 1,
          status: idx < 2 ? 'RELEASED' : 'CLOSED',
          created_at: new Date('2026-11-10T08:00:00Z'),
          closed_at: new Date('2026-11-10T12:00:00Z'),
          updated_at: new Date('2026-11-10T12:00:00Z'),
        })))
        .mockResolvedValueOnce([]);

      const res = await request(app)
        .get('/api/dashboard/manager?period=7days')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.portal).toBe('manager');
      expect(res.body.data.kpis.length).toBeGreaterThan(0);
      expect(res.body.data.charts.trend).toBeDefined();
      expect(res.body.data.charts.distribution).toEqual([
        { category: 'APPROVED', count: 8 },
        { category: 'IN_PROGRESS', count: 10 },
      ]);
      expect(res.body.data.charts.stagePipeline).toHaveLength(8);
      expect(res.body.data.charts.stagePipeline).toContainEqual({ status: 'CLOSED', count: 5 });
    });

    it("[AT-API-186][UC-44] DASH-MGR-REDESIGN: returns management insights and bounds active work orders", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 2,
        is_active: true,
        roles: [{ role: { name: 'MANAGER' } }],
      });
      (prisma.invoice.aggregate as any).mockResolvedValue({ _sum: { total_amount: 0 } });
      (prisma.invoice.findMany as any).mockResolvedValue([]);
      (prisma.quotation.groupBy as any).mockResolvedValue([]);
      (prisma.workOrder.count as any).mockResolvedValue(0);
      (prisma.workOrder.groupBy as any).mockResolvedValue([]);
      (prisma.workOrder.findMany as any).mockResolvedValue([]);
      (prisma.job.findMany as any).mockResolvedValue([]);
      (prisma.qcRecord.groupBy as any).mockResolvedValue([]);
      (prisma.qcItem.groupBy as any).mockResolvedValue([]);
      (prisma.employee.findMany as any).mockResolvedValue([]);
      (prisma.jobLabour.findMany as any).mockResolvedValue([]);
      (prisma.user.findMany as any).mockResolvedValue([]);
      (prisma.stockAdjustment.count as any).mockResolvedValue(0);
    (prisma.stockAdjustment.findMany as any).mockResolvedValue([]);
      (prisma.inventoryItem.findMany as any).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/dashboard/manager?period=7days')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.kpis.map((kpi: { key: string }) => kpi.key)).toEqual([
        'totalRevenue', 'activeWorkOrders', 'qcPassRate', 'criticalAlerts',
      ]);
      expect(res.body.data.financialSummary).toBeDefined();
      expect(res.body.data.alerts.summary).toBeDefined();
      expect(res.body.data.workforce).toBeDefined();
      expect(res.body.data.quality).toBeDefined();
      expect(res.body.data.operationalMetrics).toBeDefined();
      expect(prisma.workOrder.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 })
      );
    });

    it("[AT-API-187][UC-44] DASH-MGR-CUSTOM: fills date buckets and returns QC, SLA, stock adjustment and low-stock alerts", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 2,
        is_active: true,
        roles: [{ role: { name: 'MANAGER' } }],
      });
      (prisma.invoice.aggregate as any).mockResolvedValue({ _sum: { total_amount: 0 } });
      (prisma.invoice.findMany as any).mockResolvedValueOnce([]).mockResolvedValueOnce([]);
      (prisma.quotation.groupBy as any).mockResolvedValue([]);
      (prisma.workOrder.count as any).mockResolvedValueOnce(0).mockResolvedValueOnce(4).mockResolvedValueOnce(1);
      (prisma.workOrder.groupBy as any).mockResolvedValue([]);
      (prisma.workOrder.findMany as any).mockResolvedValue([]);
      (prisma.job.findMany as any).mockResolvedValue([
        {
          id: 77,
          name: 'Kiểm tra hệ thống phanh',
          status: 'IN_PROGRESS',
          started_at: new Date(Date.now() - 4 * 60 * 60 * 1000),
          estimated_hours: 1,
          is_rework: false,
          wo_service: {
            work_order: { id: 501, wo_number: 'WO-501', vehicle: { license_plate: '51A-12345' } },
          },
          labours: [],
        },
      ]);
      (prisma.qcRecord.groupBy as any).mockResolvedValue([
        { overall_result: 'PASS', _count: { id: 3 } },
        { overall_result: 'FAIL', _count: { id: 1 } },
      ]);
      (prisma.qcItem.groupBy as any).mockResolvedValue([
        { item_name: 'Phanh', _count: { id: 1 } },
      ]);
      (prisma.employee.findMany as any).mockResolvedValue([]);
      (prisma.jobLabour.findMany as any).mockResolvedValue([]);
      (prisma.user.findMany as any).mockResolvedValue([]);
      (prisma.stockAdjustment.count as any).mockResolvedValue(12);
      (prisma.stockAdjustment.findMany as any).mockResolvedValue([
        {
          id: 19,
          created_at: new Date(),
          adjustment_quantity: -1,
          reason: 'Kiểm kê',
          item: { sku: 'BRK-01', part_category: { name: 'Má phanh' } },
        },
      ]);
      (prisma.inventoryItem.findMany as any).mockResolvedValue([
        { id: 44, sku: 'BRK-02', on_hand: 0, reorder_level: 2, part_category: { name: 'Má phanh' } },
      ]);

      const res = await request(app)
        .get('/api/dashboard/manager?period=custom&start_date=2026-11-01&end_date=2026-11-03')
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.charts.trend).toHaveLength(3);
      expect(res.body.data.quality.qcPassRate).toBe(75);
      expect(res.body.data.alerts.summary).toMatchObject({
        overdueJobs: 1,
        pendingStockAdjustments: 12,
        outOfStockItems: 1,
      });
      expect(res.body.data.alerts.items.some((item: { type: string }) => item.type === 'OVERDUE_JOB')).toBe(true);
    });
  });

  describe('GET /api/dashboard/sa', () => {
    it("[AT-API-188][UC-44] DASH-03: Service Advisor lấy dữ liệu KPI cá nhân hóa từ DB (không dùng số liệu giả)", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 3,
        is_active: true,
        roles: [{ role: { name: 'SERVICE ADVISOR' } }],
      });

      (prisma.invoice.aggregate as any)
        .mockResolvedValueOnce({ _sum: { total_amount: 15000000 } })
        .mockResolvedValueOnce({ _sum: { total_amount: 10000000 } });
      (prisma.quotation.groupBy as any)
        .mockResolvedValueOnce([
          { status: 'APPROVED', _count: { id: 3 } },
          { status: 'SENT', _count: { id: 1 } },
        ])
        .mockResolvedValueOnce([
          { status: 'APPROVED', _count: { id: 1 } },
          { status: 'REJECTED', _count: { id: 1 } },
        ]);
      (prisma.workOrder.count as any)
        .mockResolvedValueOnce(4)
        .mockResolvedValueOnce(2);
      (prisma.workOrder.groupBy as any)
        .mockResolvedValueOnce([
          { status: 'IN_PLANNING', _count: { id: 2 } },
          { status: 'PENDING_APPROVAL', _count: { id: 1 } },
          { status: 'RELEASED', _count: { id: 1 } },
          { status: 'CLOSED', _count: { id: 4 } },
        ])
        .mockResolvedValueOnce([
          { source_type: 'APPOINTMENT', _count: { id: 3 } },
          { source_type: 'WALK_IN', _count: { id: 1 } },
        ]);
      (prisma.invoice.findMany as any).mockResolvedValue([
        { issued_at: new Date('2026-11-20T10:00:00Z'), total_amount: 5000000 },
        { issued_at: new Date('2026-11-21T10:00:00Z'), total_amount: 10000000 },
      ]);
      (prisma.workOrder.findMany as any).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/dashboard/sa?period=7days')
        .set('Authorization', `Bearer ${saToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.portal).toBe('sa');
      expect(res.body.data.kpis).toEqual([
        expect.objectContaining({ key: 'personalRevenue', value: 15000000, prevValue: 10000000 }),
        expect.objectContaining({ key: 'quotationApprovalRate', value: 75, prevValue: 50 }),
        expect.objectContaining({ key: 'completedWos', value: 4, prevValue: 2 }),
        expect.objectContaining({ key: 'activeWosCount', value: 3 }),
      ]);
      expect(res.body.data.charts.stagePipeline).toHaveLength(8);
      expect(res.body.data.charts.stagePipeline).toContainEqual({ status: 'CLOSED', count: 5 });
      expect(res.body.data.charts.sourceBreakdown).toEqual([
        { sourceType: 'APPOINTMENT', count: 3, pct: 75 },
        { sourceType: 'WALK_IN', count: 1, pct: 25 },
        { sourceType: 'TOW_IN', count: 0, pct: 0 },
      ]);
      expect(res.body.data.charts.revenueTrend).toHaveLength(2);
    });

    it("[AT-API-189][UC-44] DASH-03-ISOLATION: Chặn xem dữ liệu SA khác kể cả khi truyền ?scope=workshop", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 3,
        is_active: true,
        roles: [{ role: { name: 'SERVICE ADVISOR' } }],
      });

      (prisma.invoice.aggregate as any).mockResolvedValue({ _sum: { total_amount: 0 } });
      (prisma.quotation.groupBy as any).mockResolvedValue([]);
      (prisma.workOrder.count as any).mockResolvedValue(0);
      (prisma.workOrder.groupBy as any).mockResolvedValue([]);
      (prisma.invoice.findMany as any).mockResolvedValue([]);
      (prisma.workOrder.findMany as any).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/dashboard/sa?scope=workshop&period=7days')
        .set('Authorization', `Bearer ${saToken}`);

      expect(res.status).toBe(200);

      for (const call of (prisma.invoice.aggregate as any).mock.calls) {
        expect(call[0].where.work_order).toEqual({ advisor_id: 3 });
      }
      for (const call of (prisma.invoice.findMany as any).mock.calls) {
        expect(call[0].where.work_order).toEqual({ advisor_id: 3 });
      }
      for (const call of (prisma.quotation.groupBy as any).mock.calls) {
        expect(call[0].where.work_order).toEqual({ advisor_id: 3 });
      }
      for (const call of (prisma.workOrder.count as any).mock.calls) {
        expect(call[0].where.advisor_id).toBe(3);
      }
      for (const call of (prisma.workOrder.groupBy as any).mock.calls) {
        expect(call[0].where.advisor_id).toBe(3);
      }
      for (const call of (prisma.workOrder.findMany as any).mock.calls) {
        expect(call[0].where.advisor_id).toBe(3);
      }
    });
  });

  describe('GET /api/dashboard/staff', () => {
    it("[AT-API-190][UC-44] DASH-04: Staff / Kỹ thuật viên lấy dashboard công việc và tiếp nhận", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 4,
        is_active: true,
        roles: [{ role: { name: 'TECHNICIAN' } }],
      });
      (prisma.employee.findUnique as any).mockResolvedValue({ id: 101, user_id: 4 });

      (prisma.appointment.count as any).mockResolvedValue(7);
      (prisma.job.count as any).mockResolvedValue(3);
      (prisma.inventoryItem.count as any).mockResolvedValue(1);
      (prisma.job.findMany as any).mockResolvedValue([]);

      const res = await request(app)
        .get('/api/dashboard/staff?scope=my')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.portal).toBe('staff');
    });
  });

  describe('Validation & Role Guards', () => {
    it("[AT-API-191][UC-44] DASH-05: Trả về 400 Bad Request nếu param :portal không hợp lệ", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 1,
        is_active: true,
        roles: [{ role: { name: 'ADMIN' } }],
      });

      const res = await request(app)
        .get('/api/dashboard/invalid_portal')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("[AT-API-192][UC-44] DASH-06: Trả về 403 Forbidden nếu user không có quyền truy cập portal tương ứng", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 4,
        is_active: true,
        roles: [{ role: { name: 'TECHNICIAN' } }],
      });

      // Technician cố tình gọi vào admin dashboard
      const res = await request(app)
        .get('/api/dashboard/admin')
        .set('Authorization', `Bearer ${staffToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });
});

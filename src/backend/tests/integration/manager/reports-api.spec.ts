import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';
import { generateToken } from '../../../src/utils/jwt.util';
import prisma from '../../../src/utils/prisma';
import { reportService } from '../../../src/services/report.service';
import { executiveReportService } from '../../../src/services/reports/executive-report.service';
import { financialReportService } from '../../../src/services/reports/financial-report.service';
import { operationsReportService } from '../../../src/services/reports/operations-report.service';
import { inventoryReportService } from '../../../src/services/reports/inventory-report.service';
import { qualityWarrantyReportService } from '../../../src/services/reports/quality-warranty-report.service';
import { reportExportService } from '../../../src/services/reports/report-export.service';
import { reportExportJobService } from '../../../src/services/reports/report-export-job.service';

vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: vi.fn() },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
    $queryRaw: vi.fn().mockResolvedValue([]),
  },
}));

describe('Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86)', () => {
  const managerToken = generateToken({
    id: 10,
    email: 'manager@autocare.vn',
    fullName: 'Quản lý Xưởng',
    roles: ['MANAGER'],
  });
  const accountantToken = generateToken({
    id: 15,
    email: 'accountant@autocare.vn',
    fullName: 'Kế toán Dịch vụ',
    roles: ['ACCOUNTANT'],
  });
  const saToken = generateToken({
    id: 20,
    email: 'sa@autocare.vn',
    fullName: 'Cố vấn Dịch vụ',
    roles: ['SA'],
  });

  const mockUserWithPermissions = (
    id: number,
    roleName: string,
    permissionCodes: string[],
    portalScope: 'INTERNAL' | 'CUSTOMER' = 'INTERNAL'
  ) => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id,
      email: `${roleName.toLowerCase()}@autocare.vn`,
      full_name: roleName,
      is_active: true,
      roles: [
        {
          role: {
            name: roleName,
            is_active: true,
            is_assignable_permissions: true,
            portal_scope: portalScope,
            permissions: permissionCodes.map((code) => ({
              permission: { code },
            })),
          },
        },
      ],
    });
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("[AT-API-146][UC-54] RPT-API-01: Chặn truy cập cả báo cáo v1 và v2 khi không có token (401)", async () => {
    const v1Res = await request(app).get('/api/reports/operational?type=revenue');
    expect(v1Res.status).toBe(401);

    const v2Res = await request(app).get('/api/v2/reports/executive');
    expect(v2Res.status).toBe(401);
  });

  it("[AT-API-147][UC-54] RPT-API-02: Chặn người dùng thiếu permission analytics.report.view (403)", async () => {
    mockUserWithPermissions(20, 'SA', ['work_order.view']);

    const v1Res = await request(app)
      .get('/api/reports/operational?type=revenue')
      .set('Authorization', `Bearer ${saToken}`);
    expect(v1Res.status).toBe(403);

    const v2Res = await request(app)
      .get('/api/v2/reports/executive')
      .set('Authorization', `Bearer ${saToken}`);
    expect(v2Res.status).toBe(403);
  });

  it("[AT-API-148][UC-54] RPT-API-03: Kiểm soát quyền theo domain: financial.view xem được /financial (200) nhưng bị chặn tại /inventory & /executive (403)", async () => {
    mockUserWithPermissions(15, 'ACCOUNTANT', ['analytics.report.financial.view']);
    vi.spyOn(financialReportService, 'getFinancialReport').mockResolvedValue({
      summary: { totalRevenue: 150000000, invoiceCount: 25 },
      series: [],
    } as any);

    const okFin = await request(app)
      .get('/api/v2/reports/financial?basis=cash')
      .set('Authorization', `Bearer ${accountantToken}`);
    expect(okFin.status).toBe(200);
    expect(okFin.body.data.summary.totalRevenue).toBe(150000000);

    const deniedInv = await request(app)
      .get('/api/v2/reports/inventory')
      .set('Authorization', `Bearer ${accountantToken}`);
    expect(deniedInv.status).toBe(403);

    const deniedExec = await request(app)
      .get('/api/v2/reports/executive')
      .set('Authorization', `Bearer ${accountantToken}`);
    expect(deniedExec.status).toBe(403);
  });

  it("[AT-API-149][UC-54] RPT-API-04: GET /api/reports/operational trả 200 cho type=revenue|services|inventory với quyền hợp lệ (UC-54)", async () => {
    mockUserWithPermissions(10, 'MANAGER', ['analytics.report.view']);
    const spy = vi.spyOn(reportService, 'getOperationalReport').mockResolvedValue({
      summary: { totalRevenue: 88000000 },
      rows: [{ date: '2026-12-01', totalRevenue: 88000000, count: 12 }],
    } as any);

    const res = await request(app)
      .get('/api/reports/operational?type=revenue&start=2026-12-01&end=2026-12-09')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary.totalRevenue).toBe(88000000);
    expect(spy).toHaveBeenCalledWith('revenue', '2026-12-01', '2026-12-09');
  });

  it("[AT-API-150][UC-86] RPT-API-05: GET /api/reports/warranty kiểm tra role check controller (SA -> 403), Joi schema (400) và MANAGER -> 200 (UC-86)", async () => {
    // SA dù được cấp analytics.report.view vẫn bị chặn bởi role check chuyên trách ở report.controller
    mockUserWithPermissions(20, 'SA', ['analytics.report.view']);
    const saRes = await request(app)
      .get('/api/reports/warranty')
      .set('Authorization', `Bearer ${saToken}`);
    expect(saRes.status).toBe(403);

    // MANAGER truyền groupBy không hợp lệ -> 400
    mockUserWithPermissions(10, 'MANAGER', ['analytics.report.view']);
    const badQuery = await request(app)
      .get('/api/reports/warranty?groupBy=INVALID_GROUP')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(badQuery.status).toBe(400);

    // MANAGER hợp lệ -> 200
    vi.spyOn(reportService, 'getWarrantyReport').mockResolvedValue({
      summary: { totalWarrantyCases: 4, warrantyRate: 5.2 },
      topFaultyParts: [],
    } as any);
    const okRes = await request(app)
      .get('/api/reports/warranty?groupBy=PART&startDate=2026-12-01&endDate=2026-12-09')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.summary.totalWarrantyCases).toBe(4);
  });

  it("[AT-API-151][UC-54,UC-86] RPT-API-06: Các endpoint /api/v2/reports/* (executive, services, inventory, workshop, workforce, quality, warranty) trả 200 (UC-54, UC-86)", async () => {
    mockUserWithPermissions(10, 'MANAGER', ['analytics.report.view']);
    vi.spyOn(executiveReportService, 'getExecutiveReport').mockResolvedValue({ kpis: { revenue: 100 } } as any);
    vi.spyOn(operationsReportService, 'getServicesReport').mockResolvedValue({ rows: [] } as any);
    vi.spyOn(inventoryReportService, 'getInventoryReport').mockResolvedValue({ items: [] } as any);
    vi.spyOn(operationsReportService, 'getWorkshopReport').mockResolvedValue({ stages: [] } as any);
    vi.spyOn(operationsReportService, 'getWorkforceReport').mockResolvedValue({ technicians: [] } as any);
    vi.spyOn(qualityWarrantyReportService, 'getQualityReport').mockResolvedValue({ reworkRate: 2.1 } as any);
    vi.spyOn(qualityWarrantyReportService, 'getWarrantyReport').mockResolvedValue({ warrantyClaims: 3 } as any);

    const endpoints = [
      '/api/v2/reports/executive',
      '/api/v2/reports/services',
      '/api/v2/reports/inventory',
      '/api/v2/reports/workshop',
      '/api/v2/reports/workforce',
      '/api/v2/reports/quality',
      '/api/v2/reports/warranty',
    ];

    for (const ep of endpoints) {
      const res = await request(app).get(ep).set('Authorization', `Bearer ${managerToken}`);
      expect(res.status, ep).toBe(200);
      expect(res.body.success).toBe(true);
    }
  });

  it("[AT-API-152][UC-54] RPT-API-07: Validate khoảng thời gian báo cáo v2 thực tế trả 400 INVALID_REPORT_PERIOD khi startDate > endDate hoặc > 366 ngày", async () => {
    mockUserWithPermissions(10, 'MANAGER', ['analytics.report.view']);

    const reversedRange = await request(app)
      .get('/api/v2/reports/executive?startDate=2026-12-10&endDate=2026-12-01')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(reversedRange.status).toBe(400);
    expect(reversedRange.body.error.code).toBe('INVALID_REPORT_PERIOD');

    const overMaxRange = await request(app)
      .get('/api/v2/reports/executive?startDate=2025-01-01&endDate=2026-12-01')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(overMaxRange.status).toBe(400);
    expect(overMaxRange.body.error.code).toBe('INVALID_REPORT_PERIOD');
  });

  it("[AT-API-153][UC-54] RPT-API-08: Chặn xuất báo cáo (403) khi user có quyền .view nhưng thiếu quyền .export", async () => {
    mockUserWithPermissions(15, 'ACCOUNTANT', ['analytics.report.financial.view']);

    const exportRes = await request(app)
      .get('/api/v2/reports/export?scope=financial&format=csv')
      .set('Authorization', `Bearer ${accountantToken}`);
    expect(exportRes.status).toBe(403);

    const jobRes = await request(app)
      .post('/api/v2/reports/export-jobs')
      .set('Authorization', `Bearer ${accountantToken}`)
      .send({ scope: 'financial', format: 'csv' });
    expect(jobRes.status).toBe(403);
  });

  it("[AT-API-154][UC-54] RPT-API-09: GET /api/v2/reports/export?scope=financial&format=csv trả 200 với headers tệp xuất và metadata dòng (UC-54)", async () => {
    mockUserWithPermissions(15, 'ACCOUNTANT', [
      'analytics.report.financial.view',
      'analytics.report.financial.export',
    ]);
    vi.spyOn(reportExportService, 'exportReport').mockResolvedValue({
      format: 'csv',
      contentType: 'text/csv; charset=utf-8',
      fileName: 'bao-cao-tai-chinh-20261209.csv',
      rowCount: 18,
      truncated: false,
      buffer: Buffer.from('\uFEFFdate,revenue\n2026-12-01,15000000\n', 'utf8'),
    } as any);

    const res = await request(app)
      .get('/api/v2/reports/export?scope=financial&format=csv&startDate=2026-12-01&endDate=2026-12-09')
      .set('Authorization', `Bearer ${accountantToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['x-report-row-count']).toBe('18');
    expect(res.headers['x-report-truncated']).toBe('false');
    expect(res.headers['content-disposition']).toContain('bao-cao-tai-chinh-20261209.csv');
  });

  it("[AT-API-155][UC-54] RPT-API-10: Vòng đời tác vụ xuất báo cáo bất đồng bộ: POST /export-jobs (202), GET list/status và download URL (200)", async () => {
    mockUserWithPermissions(10, 'MANAGER', ['analytics.report.view', 'analytics.report.export']);

    vi.spyOn(reportExportJobService, 'enqueueExportJob').mockResolvedValue({
      id: 'job-2026-001',
      status: 'queued',
      scope: 'executive',
      format: 'pdf',
      requestedAt: '2026-12-09T10:00:00.000Z',
      expiresAt: '2026-12-10T10:00:00.000Z',
      fileName: 'bao-cao-tong-quan.pdf',
    });
    vi.spyOn(reportExportJobService, 'listExportJobs').mockResolvedValue([
      {
        id: 'job-2026-001',
        status: 'completed',
        scope: 'executive',
        format: 'pdf',
        requestedAt: '2026-12-09T10:00:00.000Z',
        expiresAt: '2026-12-10T10:00:00.000Z',
        fileName: 'bao-cao-tong-quan.pdf',
        rowCount: 42,
        truncated: false,
      },
    ]);
    vi.spyOn(reportExportJobService, 'getExportJobDownload').mockResolvedValue({
      storage: 's3',
      url: 'https://s3.example.com/reports/bao-cao-tong-quan.pdf',
      fileName: 'bao-cao-tong-quan.pdf',
      contentType: 'application/pdf',
    });

    const createJob = await request(app)
      .post('/api/v2/reports/export-jobs')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ scope: 'executive', format: 'pdf' });
    expect(createJob.status).toBe(202);
    expect(createJob.body.data.id).toBe('job-2026-001');

    const listJobs = await request(app)
      .get('/api/v2/reports/export-jobs')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(listJobs.status).toBe(200);
    expect(listJobs.body.data).toHaveLength(1);

    const downloadJob = await request(app)
      .get('/api/v2/reports/export-jobs/job-2026-001/download')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(downloadJob.status).toBe(200);
    expect(downloadJob.body.data.downloadUrl).toContain('https://s3.example.com');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { MovementType, WorkOrderType } from '@prisma/client';

const { recordSafeMock } = vi.hoisted(() => ({ recordSafeMock: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../../../src/services/audit-log.service', () => ({
  auditLogService: { recordSafe: recordSafeMock },
}));

import { parseReportDateRange } from '../../../src/services/reports/report-date.util';
import { reportExportQuerySchema, validateReportQuery, type ReportQuery } from '../../../src/dtos/report-v2.dto';
import {
  allocateActualHours,
  attributeWarrantyJobs,
  calculateStockMovementTotals,
  summarizeCycleTime,
} from '../../../src/services/reports/report-calculation.util';
import { calculatePeriodLedgerRow, formatInventoryItemName } from '../../../src/services/reports/inventory-report.service';
import { aggregateRevenueSeries } from '../../../src/services/reports/financial-report.service';
import { buildWarrantyWorkOrderFilter } from '../../../src/services/reports/quality-warranty-report.service';
import { capExportRows, reportExportService, toCsv } from '../../../src/services/reports/report-export.service';
import { requirePermissionSets, requirePermissions } from '../../../src/middlewares/permission.middleware';
import { withReportCache } from '../../../src/services/reports/report-cache.util';
import { escapeCsvCell } from '../../../src/utils/audit-sanitizer.util';
import { maskExportRows } from '../../../src/services/reports/report-pii-masker.util';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Operational report date range seam', () => {
  it("[AT-UT-321][UC-54] maps a GMT+7 date-only day to a half-open UTC interval", () => {
    const range = parseReportDateRange('2026-12-04', '2026-12-04', new Date('2026-12-05T00:00:00.000Z'));

    expect(range.startUtc.toISOString()).toBe('2026-12-03T17:00:00.000Z');
    expect(range.endExclusiveUtc.toISOString()).toBe('2026-12-04T17:00:00.000Z');
    expect(range.previousPeriod.startUtc.toISOString()).toBe('2026-12-02T17:00:00.000Z');
    expect(range.previousPeriod.endExclusiveUtc.toISOString()).toBe('2026-12-03T17:00:00.000Z');
  });

  it("[AT-UT-322][UC-54] accepts 366 inclusive days and rejects 367 days or impossible dates", () => {
    expect(parseReportDateRange('2024-01-01', '2024-12-31').dayCount).toBe(366);
    expect(() => parseReportDateRange('2023-01-01', '2024-01-02')).toThrow(/tối đa là 366 ngày/);
    expect(() => parseReportDateRange('2026-02-30', '2026-03-01')).toThrow(/ngày lịch hợp lệ/);
  });
});

describe('Operational report calculations', () => {
  it("[AT-UT-323][UC-54] normalizes negative ISSUE and positive RETURN quantities into net-positive cost and quantity", () => {
    const totals = calculateStockMovementTotals([
      { movementType: MovementType.ISSUE, quantity: -2, unitCost: 100 },
      { movementType: MovementType.RETURN, quantity: 1, unitCost: 100 },
    ]);
    expect(totals.netIssuedQuantity).toBe(1);
    expect(totals.netIssuedCost).toBe(100);
  });

  it("[AT-UT-324][UC-54] allocates actual hours by estimated weights and uses equal split only when weights are missing", () => {
    expect(allocateActualHours(6, [
      { employeeId: 1, estimatedHours: 1 },
      { employeeId: 2, estimatedHours: 2 },
    ])).toEqual([
      { employeeId: 1, actualHours: 2, allocationMethod: 'estimated_weight' },
      { employeeId: 2, actualHours: 4, allocationMethod: 'estimated_weight' },
    ]);
    expect(allocateActualHours(4, [
      { employeeId: 1, estimatedHours: null },
      { employeeId: 2, estimatedHours: 0 },
    ]).map((row) => row.actualHours)).toEqual([2, 2]);
  });

  it("[AT-UT-325][UC-54] uses only release/close completion events for cycle time and keeps denominator coverage consistent", () => {
    const rows = [
      {
        createdAt: new Date('2026-12-01T00:00:00Z'),
        releasedAt: new Date('2026-12-01T02:00:00Z'),
        closedAt: null,
        updated_at: new Date('2026-12-01T05:00:00Z'),
      },
      {
        createdAt: new Date('2026-12-01T00:00:00Z'),
        releasedAt: null,
        closedAt: null,
        updated_at: new Date('2026-12-01T03:00:00Z'),
      },
    ];
    expect(summarizeCycleTime(rows)).toEqual({ cycleTimeHours: 2, measuredCount: 1, totalCompletedCount: 2 });
  });

  it("[AT-UT-326][UC-54] derives inventory item labels from category and optional brand", () => {
    expect(formatInventoryItemName('Lọc gió', 'Denso')).toBe('Lọc gió - Denso');
    expect(formatInventoryItemName('Lọc gió', null)).toBe('Lọc gió');
  });

  it("[AT-UT-327][UC-54] calculates period stock ledger and flags a movement mismatch", () => {
    expect(calculatePeriodLedgerRow({
      itemId: 1, sku: 'F-1', name: 'Lọc gió', onHand: 9, receiptQty: 5,
      issueQty: 2, returnQty: 1, adjustmentQty: -1, netChange: 3,
      postPeriodNetChange: 1, allTimeMovementNet: 8,
    })).toMatchObject({ openingOnHand: 5, closingOnHand: 8, reconciled: false });
  });

  it("[AT-UT-328][UC-54] rolls daily revenue into GMT+7 week and month buckets", () => {
    const daily = [
      { date: '2026-11-30', revenue: 100, invoiceCount: 1 },
      { date: '2026-12-02', revenue: 200, invoiceCount: 2 },
      { date: '2026-12-07', revenue: 300, invoiceCount: 3 },
    ];
    expect(aggregateRevenueSeries(daily, 'week')).toEqual([
      { date: '2026-11-30', revenue: 300, invoiceCount: 3 },
      { date: '2026-12-07', revenue: 300, invoiceCount: 3 },
    ]);
    expect(aggregateRevenueSeries(daily, 'month')).toEqual([
      { date: '2026-11', revenue: 100, invoiceCount: 1 },
      { date: '2026-12', revenue: 500, invoiceCount: 5 },
    ]);
  });
});

describe('Warranty report rules', () => {
  it("[AT-UT-329][UC-54] includes WARRANTY orders and MIXED orders only when warranty jobs or parts exist", () => {
    const where = buildWarrantyWorkOrderFilter(new Date('2026-12-01T17:00:00Z'), new Date('2026-12-02T17:00:00Z'));
    expect(where.OR[0].order_type).toBe(WorkOrderType.WARRANTY);
    const mixedRule = where.OR[1] as { order_type: WorkOrderType; services: unknown };
    expect(mixedRule.order_type).toBe(WorkOrderType.MIXED);
    expect(JSON.stringify(mixedRule.services)).toContain('is_warranty');
  });

  it("[AT-UT-330][UC-54] attributes only to original-job technicians and counts null or unstaffed originals as unattributed", () => {
    const result = attributeWarrantyJobs(
      [
        { id: 50, originalJobId: 10 },
        { id: 51, originalJobId: null },
        { id: 52, originalJobId: 11 },
      ],
      [
        { id: 10, labours: [{ employeeId: 7, employeeName: 'KTV công việc gốc' }] },
        { id: 11, labours: [] },
      ]
    );
    expect(result.technicians).toEqual([{ technicianId: 7, technicianName: 'KTV công việc gốc', warrantyJobCount: 1 }]);
    expect(result.unattributedCount).toBe(2);
    expect(result.technicians.some((row) => row.technicianName.includes('sửa'))).toBe(false);
  });
});

describe('Report export safety', () => {
  it("[AT-UT-331][UC-54] neutralizes spreadsheet formulas in CSV cells", () => {
    const csv = toCsv([{ label: 'Doanh thu', value: '=SUM(A1)' }]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=SUM(A1)");
  });

  it("[AT-UT-332][UC-54] neutralizes pipe formulas and removes NUL bytes from CSV cells", () => {
    expect(escapeCsvCell('|cmd')).toBe('"\'|cmd"');
    expect(escapeCsvCell('SKU\0-1')).toBe('"SKU-1"');
  });

  it("[AT-UT-333][UC-54] preserves export filters and accepts combined scopes plus JSON format", () => {
    const query = validateReportQuery<ReportQuery>(reportExportQuerySchema, {
      scope: 'operations',
      format: 'json',
      serviceId: 11,
      categoryId: 4,
      sku: 'FILTER-1',
      sortBy: 'deficit',
      groupBy: 'template',
      table: 'series',
    });
    expect(query).toMatchObject({
      scope: 'operations', format: 'json', serviceId: 11, categoryId: 4,
      sku: 'FILTER-1', sortBy: 'deficit', groupBy: 'template', table: 'series',
    });
  });

  it("[AT-UT-334][UC-54] accepts actual report sheet keys for CSV selection without dropping legacy keys", () => {
    const acceptedSheets = [
      'paymentMethodMix', 'revenueByLineType', 'dailyPaymentReconciliation', 'services',
      'periodLedgerSummary', 'warrantyRows', 'executiveSummary', 'topConsumedItems',
    ];
    for (const table of acceptedSheets) {
      const query = validateReportQuery<ReportQuery>(reportExportQuerySchema, {
        scope: table === 'periodLedgerSummary' || table === 'topConsumedItems' ? 'inventory'
          : table === 'warrantyRows' ? 'quality-warranty' : 'financial',
        format: 'csv', table,
      });
      expect(query.table).toBe(table);
    }
    expect(validateReportQuery<ReportQuery>(reportExportQuerySchema, {
      scope: 'financial', format: 'csv', table: 'rows',
    }).table).toBe('rows');
  });

  it("[AT-UT-335][UC-54] shares one in-flight report load for concurrent cache misses", async () => {
    let resolveLoad!: (value: string) => void;
    const load = vi.fn(() => new Promise<string>((resolve) => { resolveLoad = resolve; }));
    const first = withReportCache('single-flight-test', { day: 1 }, 60, load);
    const second = withReportCache('single-flight-test', { day: 1 }, 60, load);
    await Promise.resolve();
    expect(load).toHaveBeenCalledTimes(1);
    resolveLoad('loaded');
    await expect(Promise.all([first, second])).resolves.toEqual(['loaded', 'loaded']);
  });

  it("[AT-UT-336][UC-54] caps exports at 5,000 rows", () => {
    const capped = capExportRows(Array.from({ length: 5005 }, (_, index) => index));
    expect(capped.rows).toHaveLength(5000);
    expect(capped.truncated).toBe(true);
  });

  it("[AT-UT-337][UC-54] requires both view and export permissions for a report export", () => {
    const middleware = requirePermissions('analytics.report.view', 'analytics.report.export');
    const req = {
      user: { id: 5, email: 'manager@example.test', roles: ['MANAGER'], permissions: ['analytics.report.view'] },
      method: 'GET', baseUrl: '/api/v2/reports', path: '/export',
    } as unknown as Request;
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
    const next = vi.fn();
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("[AT-UT-338][UC-54] allows matching granular domain permissions without global report grants", () => {
    const middleware = requirePermissionSets(
      ['analytics.report.view', 'analytics.report.export'],
      ['analytics.report.financial.view', 'analytics.report.financial.export']
    );
    const req = {
      user: { id: 5, roles: ['MANAGER'], permissions: ['analytics.report.financial.view', 'analytics.report.financial.export'] },
      method: 'POST', baseUrl: '/api/v2/reports', path: '/export-jobs',
    } as unknown as Request;
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("[AT-UT-339][UC-54] rejects unrelated granular domain permissions and retains legacy global grants", () => {
    const middleware = requirePermissionSets(
      ['analytics.report.view', 'analytics.report.export'],
      ['analytics.report.financial.view', 'analytics.report.financial.export']
    );
    const makeResponse = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response);
    const unrelatedResponse = makeResponse();
    const deniedNext = vi.fn();
    middleware({
      user: { id: 6, roles: ['MANAGER'], permissions: ['analytics.report.inventory.view', 'analytics.report.inventory.export'] },
      method: 'POST', baseUrl: '/api/v2/reports', path: '/export-jobs',
    } as unknown as Request, unrelatedResponse, deniedNext);
    expect(unrelatedResponse.status).toHaveBeenCalledWith(403);
    expect(deniedNext).not.toHaveBeenCalled();

    const legacyResponse = makeResponse();
    const legacyNext = vi.fn();
    middleware({
      user: { id: 7, roles: ['MANAGER'], permissions: ['analytics.report.view', 'analytics.report.export'] },
      method: 'GET', baseUrl: '/api/v2/reports', path: '/export',
    } as unknown as Request, legacyResponse, legacyNext);
    expect(legacyNext).toHaveBeenCalledOnce();
  });

  it("[AT-UT-340][UC-54] audits an invalid export attempt through the safe audit service", async () => {
    await expect(reportExportService.exportReport({ scope: 'not-a-report', format: 'csv' }, { id: 5, roles: ['MANAGER'] }))
      .rejects.toThrow(/Bộ lọc báo cáo không hợp lệ/);
    expect(recordSafeMock).toHaveBeenCalledWith(expect.objectContaining({
      userId: 5,
      action: 'EXPORT',
      entityType: 'OPERATIONAL_REPORT',
      status: 'FAILURE',
    }));
  });
});

describe('Report PII export guardrail', () => {
  it("[AT-UT-341][UC-54] masks PII recursively in nested objects and arrays unless the actor has pii.export", () => {
    const rows = [{
      customer: { phone_number: '0912345678', contact: { email: 'alice@example.com' } },
      vehicles: [{ license_plate: '51H-123.12' }],
    }];
    expect(maskExportRows(rows, [])).toEqual([{
      customer: { phone_number: '0912***678', contact: { email: 'a***@example.com' } },
      vehicles: [{ license_plate: '51H-***12' }],
    }]);
    expect(maskExportRows(rows, ['pii.export'])).toBe(rows);
  });
});

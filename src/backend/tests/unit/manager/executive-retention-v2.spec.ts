import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock, financialMock, workshopMock, inventoryMock, qualityMock, warrantyMock } = vi.hoisted(() => ({
  prismaMock: { $queryRaw: vi.fn() },
  financialMock: { getFinancialReport: vi.fn() },
  workshopMock: { getWorkshopReport: vi.fn() },
  inventoryMock: { getInventoryReport: vi.fn() },
  qualityMock: { getQualityReport: vi.fn(), getWarrantyReport: vi.fn() },
}));

vi.mock('../../../src/utils/prisma', () => ({ __esModule: true, default: prismaMock }));
vi.mock('../../../src/services/reports/report-cache.util', () => ({
  reportCacheTtl: vi.fn(() => 60),
  withReportCache: async (_key: string, _query: unknown, _ttl: number, load: () => Promise<unknown>) => load(),
}));
vi.mock('../../../src/services/reports/financial-report.service', () => ({ financialReportService: financialMock }));
vi.mock('../../../src/services/reports/operations-report.service', () => ({ operationsReportService: workshopMock }));
vi.mock('../../../src/services/reports/inventory-report.service', () => ({ inventoryReportService: inventoryMock }));
vi.mock('../../../src/services/reports/quality-warranty-report.service', () => ({ qualityWarrantyReportService: qualityMock }));

import { executiveReportService } from '../../../src/services/reports/executive-report.service';

beforeEach(() => {
  vi.clearAllMocks();
  financialMock.getFinancialReport.mockResolvedValue({
    basis: 'cash',
    revenue: { total: 12000, paidInvoiceCount: 2, comparison: null },
    receivables: { openInvoiceCount: 0, amountDue: 0 },
  });
  workshopMock.getWorkshopReport.mockResolvedValue({
    completedWorkOrders: 4,
    cycleTimeHours: 2,
    cycleTimeCoverage: { measuredCount: 4, totalCompletedCount: 4 },
  });
  inventoryMock.getInventoryReport.mockResolvedValue({
    snapshot: { lowStockCount: 0, outOfStockCount: 0, estimatedCostValue: 1000 },
  });
  qualityMock.getQualityReport.mockResolvedValue({
    metrics: { overallPassRate: 100, reworkRate: 0, qcRecordCount: 4 },
    coverage: { recordsWithItems: 4, recordsWithoutItems: 0 },
  });
  qualityMock.getWarrantyReport.mockResolvedValue({
    metrics: { warrantyWorkOrderCount: 0, netWarrantyPartCost: 0, unattributedWarrantyJobCount: 0 },
    attribution: { technicianRows: [], unattributedCount: 0 },
  });
  prismaMock.$queryRaw.mockResolvedValue([{ total_customers: 10, returning_customers: 3 }]);
});

describe('Executive customer retention', () => {
  it("[AT-UT-282][UC-54] reports the eligible returning-customer count and rate from aggregated database counts", async () => {
    const report = await executiveReportService.getExecutiveReport({
      startDate: '2026-12-01',
      endDate: '2026-12-07',
    });

    expect(report.customerRetention).toEqual({
      totalCustomersInPeriod: 10,
      returningCustomers: 3,
      returningRate: 30,
    });
  });
});

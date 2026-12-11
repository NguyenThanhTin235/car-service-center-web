import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock, recordSafeMock, getWorkshopConfigMock } = vi.hoisted(() => ({
  prismaMock: {
    $queryRaw: vi.fn(),
    invoice: { aggregate: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    payment: { groupBy: vi.fn() },
    quotation: { groupBy: vi.fn() },
    inventoryItem: { count: vi.fn(), findMany: vi.fn() },
  },
  recordSafeMock: vi.fn().mockResolvedValue(undefined),
  getWorkshopConfigMock: vi.fn().mockResolvedValue({ workshopName: 'Xưởng kiểm thử' }),
}));

vi.mock('../../../src/utils/prisma', () => ({ __esModule: true, default: prismaMock }));
vi.mock('../../../src/services/audit-log.service', () => ({ auditLogService: { recordSafe: recordSafeMock } }));
vi.mock('../../../src/services/system-config.service', () => ({ systemConfigService: { getWorkshopConfig: getWorkshopConfigMock } }));

import { financialReportService } from '../../../src/services/reports/financial-report.service';
import { inventoryReportService } from '../../../src/services/reports/inventory-report.service';
import { reportExportService } from '../../../src/services/reports/report-export.service';

const period = { startDate: '2026-12-04', endDate: '2026-12-04' };

function setupFinancialQueries() {
  prismaMock.$queryRaw
    .mockResolvedValueOnce([{ date_key: '2026-12-04', total_revenue: 1000, invoice_count: 1 }])
    .mockResolvedValueOnce([{ line_type: 'PART', total_amount: 550, line_count: 1 }])
    .mockResolvedValueOnce([{ date_key: '2026-12-04', cash: 100, card: 20, qr_transfer: 5 }]);
  prismaMock.invoice.aggregate.mockResolvedValue({ _sum: { amount_due: 0 } });
  prismaMock.invoice.count.mockResolvedValue(0);
  prismaMock.invoice.findMany.mockResolvedValue([]);
  prismaMock.payment.groupBy.mockResolvedValue([]);
  prismaMock.quotation.groupBy.mockResolvedValue([]);
}

function setupInventoryQueries() {
  prismaMock.$queryRaw.mockImplementation((query: { sql?: string }) => {
    const sql = query.sql ?? '';
    if (sql.includes('COUNT(*) AS total_skus')) {
      return Promise.resolve([{ total_skus: 2, low_stock_count: 1, out_of_stock_count: 0, estimated_value: 500 }]);
    }
    if (sql.includes('GREATEST(i.reorder_level - i.on_hand, 0)') || sql.includes('(i.on_hand * i.average_cost)')) {
      return Promise.resolve([{ id: 8 }, { id: 7 }]);
    }
    if (sql.includes('issued_qty')) {
      return Promise.resolve([
        { item_id: 7, sku: 'SKU-7', brand_name: null, category_id: 1, category_name: 'Lọc', issued_qty: 2, returned_qty: 1, issued_cost: 200, returned_cost: 100, received_qty: 3 },
      ]);
    }
    if (sql.includes('post_period_net_change')) {
      return Promise.resolve([
        { item_id: 7, sku: 'SKU-7', brand_name: null, category_name: 'Lọc', on_hand: 5, receipt_qty: 3, issue_qty: 2, return_qty: 1, adjustment_qty: 0, net_change: 2, post_period_net_change: 0, all_time_movement_net: 5 },
      ]);
    }
    return Promise.resolve([]);
  });
  prismaMock.inventoryItem.count.mockResolvedValue(2);
  prismaMock.inventoryItem.findMany.mockResolvedValue([
    { id: 7, sku: 'SKU-7', on_hand: 5, reorder_level: 4, average_cost: 100, part_category: { id: 1, name: 'Lọc' }, brand: null },
    { id: 8, sku: 'SKU-8', on_hand: 2, reorder_level: 5, average_cost: 150, part_category: { id: 1, name: 'Lọc' }, brand: null },
  ]);
}

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.$queryRaw.mockReset();
});

describe('Reporting analytics public service seams', () => {
  it("[AT-UT-342][UC-54] returns line values before invoice-level discounts and GMT+7 successful payment reconciliation", async () => {
    setupFinancialQueries();
    const report = await financialReportService.getFinancialReport({ ...period, basis: 'cash' }, { exportLimit: 100 });

    expect(report.revenueByLineType).toEqual([{ lineType: 'PART', totalAmount: 550, lineCount: 1 }]);
    expect(report.dailyPaymentReconciliation).toEqual([{ date: '2026-12-04', cash: 100, card: 20, qrTransfer: 5, total: 125 }]);
  });

  it("[AT-UT-343][UC-54] exports the pre-discount line sheet and explicitly discloses the unallocated invoice discount", async () => {
    setupFinancialQueries();
    const file = await reportExportService.exportReport({ scope: 'financial', format: 'json', ...period }, {
      id: 12,
      roles: ['MANAGER'],
      permissions: [],
    });

    const sheet = file.payload?.sheets.find((candidate) => candidate.key === 'revenueByLineType');
    expect(sheet?.columns.find((column) => column.key === 'totalAmount')?.label).toBe('Giá trị dòng trước chiết khấu');
    expect(sheet?.rows).toEqual([{ lineType: 'Phụ tùng', totalAmount: 550, lineCount: 1 }]);
    expect(file.payload?.warnings).toContain('Giá trị dòng hóa đơn được thể hiện trước chiết khấu cấp hóa đơn; không phân bổ ngược chiết khấu theo từng dòng.');
  });

  it("[AT-UT-344][UC-54] localizes DB enum values such as paymentMethod and ageBucket in exported sheets", async () => {
    setupFinancialQueries();
    prismaMock.payment.groupBy.mockResolvedValue([{ payment_method: 'QR_TRANSFER', _sum: { amount: 250000 }, _count: { id: 2 } }]);
    prismaMock.invoice.findMany.mockResolvedValue([{
      id: 1, invoice_number: 'INV-001', work_order_id: 9, amount_due: 500000, issued_at: new Date(),
    }]);

    const file = await reportExportService.exportReport({ scope: 'financial', format: 'json', ...period }, {
      id: 12, roles: ['MANAGER'], permissions: [],
    });

    const paymentSheet = file.payload?.sheets.find((candidate) => candidate.key === 'paymentMethodMix');
    const receivableSheet = file.payload?.sheets.find((candidate) => candidate.key === 'receivables');
    expect(paymentSheet?.rows).toEqual([{ paymentMethod: 'Chuyển khoản QR', totalAmount: 250000, paymentCount: 2 }]);
    expect(receivableSheet?.rows[0]).toMatchObject({ ageBucket: '0–7 ngày' });
  });

  it.each(['deficit', 'estimatedValue'] as const)("[AT-UT-345][UC-54] preserves computed %s ordering and calculates period ledger rows", async (sortBy) => {
    setupInventoryQueries();
    const report = await inventoryReportService.getInventoryReport({ ...period, sortBy, sortDir: 'desc' }, { exportLimit: 100 });

    expect(report.items.map((item) => item.id)).toEqual([8, 7]);
    expect(report.periodLedgerSummary).toMatchObject([{
      itemId: 7,
      openingOnHand: 3,
      closingOnHand: 5,
      netChange: 2,
      reconciled: true,
    }]);
    const computedSortQuery = prismaMock.$queryRaw.mock.calls
      .map(([query]) => (query as { sql?: string }).sql ?? '')
      .find((sql) => sql.includes('GREATEST(i.reorder_level - i.on_hand, 0)') || sql.includes('(i.on_hand * i.average_cost)'));
    expect(computedSortQuery).toContain(sortBy === 'deficit' ? 'GREATEST(i.reorder_level - i.on_hand, 0)' : '(i.on_hand * i.average_cost)');
  });
});

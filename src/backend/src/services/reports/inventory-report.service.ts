import { MovementType, Prisma } from '@prisma/client';
import prisma from '../../utils/prisma';
import { inventoryReportQuerySchema, validateReportQuery, type ReportQuery } from '../../dtos/report-v2.dto';
import { parseReportDateRange } from './report-date.util';
import { reportCacheTtl, withReportCache } from './report-cache.util';

const INVENTORY_TTL_SECONDS = 30;
type InventoryQuery = ReportQuery & { sku?: string; categoryId?: number; sortBy: string };

function asNumber(value: unknown): number {
  return Number(value ?? 0);
}

export function formatInventoryItemName(categoryName: string, brandName: string | null | undefined): string {
  return brandName ? `${categoryName} - ${brandName}` : categoryName;
}

export function calculatePeriodLedgerRow(row: {
  itemId: number;
  sku: string;
  name: string;
  onHand: number;
  receiptQty: number;
  issueQty: number;
  returnQty: number;
  adjustmentQty: number;
  netChange: number;
  postPeriodNetChange: number;
  allTimeMovementNet: number;
}) {
  const closingOnHand = row.onHand - row.postPeriodNetChange;
  return {
    itemId: row.itemId,
    sku: row.sku,
    name: row.name,
    openingOnHand: closingOnHand - row.netChange,
    receiptQty: row.receiptQty,
    issueQty: row.issueQty,
    returnQty: row.returnQty,
    adjustmentQty: row.adjustmentQty,
    netChange: row.netChange,
    closingOnHand,
    reconciled: Math.abs(row.onHand - row.allTimeMovementNet) < 0.001,
  };
}

class InventoryReportService {
  async getInventoryReport(input: unknown, options?: { exportLimit?: number }) {
    const query = validateReportQuery<InventoryQuery>(inventoryReportQuerySchema, input);
    const limit = options?.exportLimit
      ? Math.min(5000, Math.max(1, Math.floor(options.exportLimit)))
      : query.limit;
    const period = parseReportDateRange(query.startDate, query.endDate);
    const ttl = reportCacheTtl('inventory', period.isClosedHistorical) || INVENTORY_TTL_SECONDS;
    const loadReport = async () => {
      const itemWhere = {
        is_active: true,
        ...(query.sku ? { sku: { contains: query.sku } } : {}),
        ...(query.categoryId ? { part_category_id: query.categoryId } : {}),
      };
      const loadItems = async () => {
        if (query.sortBy !== 'deficit' && query.sortBy !== 'estimatedValue') {
          return prisma.inventoryItem.findMany({
            where: itemWhere,
            select: {
              id: true,
              sku: true,
              on_hand: true,
              reorder_level: true,
              average_cost: true,
              part_category: { select: { id: true, name: true } },
              brand: { select: { id: true, name: true } },
            },
            orderBy: query.sortBy === 'sku' ? { sku: query.sortDir }
              : query.sortBy === 'name' ? [{ part_category: { name: query.sortDir } }, { brand: { name: query.sortDir } }, { id: 'asc' }]
                : { on_hand: query.sortDir },
            skip: (query.page - 1) * limit,
            take: limit,
          });
        }

        const sortExpression = query.sortBy === 'deficit'
          ? Prisma.sql`GREATEST(i.reorder_level - i.on_hand, 0)`
          : Prisma.sql`(i.on_hand * i.average_cost)`;
        const direction = Prisma.raw(query.sortDir === 'asc' ? 'ASC' : 'DESC');
        const orderedIds = await prisma.$queryRaw<Array<{ id: number }>>(Prisma.sql`
          SELECT i.id
          FROM inventory_items i
          WHERE i.is_active = 1
            AND (${query.sku ?? null} IS NULL OR i.sku LIKE ${query.sku ? `%${query.sku}%` : null})
            AND (${query.categoryId ?? null} IS NULL OR i.part_category_id = ${query.categoryId ?? null})
          ORDER BY ${sortExpression} ${direction}, i.id ASC
          LIMIT ${limit} OFFSET ${(query.page - 1) * limit}
        `);
        if (orderedIds.length === 0) return [];
        const rows = await prisma.inventoryItem.findMany({
          where: { ...itemWhere, id: { in: orderedIds.map(({ id }) => id) } },
          select: {
            id: true,
            sku: true,
            on_hand: true,
            reorder_level: true,
            average_cost: true,
            part_category: { select: { id: true, name: true } },
            brand: { select: { id: true, name: true } },
          },
        });
        const byId = new Map(rows.map((row) => [row.id, row]));
        return orderedIds.flatMap(({ id }) => {
          const row = byId.get(id);
          return row ? [row] : [];
        });
      };
      const [snapshotRows, itemCount, items, movementRows] = await Promise.all([
        prisma.$queryRaw<Array<{ total_skus: bigint | number; low_stock_count: bigint | number; out_of_stock_count: bigint | number; estimated_value: Prisma.Decimal | number }>>(Prisma.sql`
          SELECT COUNT(*) AS total_skus,
                 SUM(CASE WHEN on_hand <= reorder_level THEN 1 ELSE 0 END) AS low_stock_count,
                 SUM(CASE WHEN on_hand <= 0 THEN 1 ELSE 0 END) AS out_of_stock_count,
                 SUM(on_hand * average_cost) AS estimated_value
          FROM inventory_items
          WHERE is_active = 1
        `),
        prisma.inventoryItem.count({ where: itemWhere }),
        loadItems(),
        prisma.$queryRaw<Array<{
          item_id: number;
          sku: string;
          brand_name: string | null;
          category_id: number;
          category_name: string;
          issued_qty: Prisma.Decimal | number;
          returned_qty: Prisma.Decimal | number;
          issued_cost: Prisma.Decimal | number;
          returned_cost: Prisma.Decimal | number;
          received_qty: Prisma.Decimal | number;
        }>>(Prisma.sql`
          SELECT i.id AS item_id, i.sku, b.name AS brand_name,
                 c.id AS category_id, c.name AS category_name,
                 SUM(CASE WHEN sm.movement_type = ${MovementType.ISSUE} THEN ABS(sm.quantity) ELSE 0 END) AS issued_qty,
                 SUM(CASE WHEN sm.movement_type = ${MovementType.RETURN} THEN ABS(sm.quantity) ELSE 0 END) AS returned_qty,
                 SUM(CASE WHEN sm.movement_type = ${MovementType.ISSUE} THEN ABS(sm.quantity) * sm.unit_cost ELSE 0 END) AS issued_cost,
                 SUM(CASE WHEN sm.movement_type = ${MovementType.RETURN} THEN ABS(sm.quantity) * sm.unit_cost ELSE 0 END) AS returned_cost,
                 SUM(CASE WHEN sm.movement_type IN (${MovementType.RECEIPT}, ${MovementType.OPENING}) THEN ABS(sm.quantity) ELSE 0 END) AS received_qty
          FROM stock_movements sm
          INNER JOIN inventory_items i ON i.id = sm.item_id
          INNER JOIN part_categories c ON c.id = i.part_category_id
          LEFT JOIN system_catalogs b ON b.id = i.brand_id
          WHERE sm.created_at >= ${period.startUtc} AND sm.created_at < ${period.endExclusiveUtc}
          GROUP BY i.id, i.sku, b.name, c.id, c.name
        `),
      ]);
      const snapshot = snapshotRows[0];
      const periodLedgerRows = await prisma.$queryRaw<Array<{
        item_id: number;
        sku: string;
        brand_name: string | null;
        category_name: string;
        on_hand: number;
        receipt_qty: Prisma.Decimal | number;
        issue_qty: Prisma.Decimal | number;
        return_qty: Prisma.Decimal | number;
        adjustment_qty: Prisma.Decimal | number;
        net_change: Prisma.Decimal | number;
        post_period_net_change: Prisma.Decimal | number;
        all_time_movement_net: Prisma.Decimal | number;
      }>>(Prisma.sql`
        SELECT i.id AS item_id, i.sku, b.name AS brand_name, c.name AS category_name, i.on_hand,
               COALESCE(SUM(CASE WHEN sm.created_at >= ${period.startUtc} AND sm.created_at < ${period.endExclusiveUtc}
                 AND sm.movement_type IN (${MovementType.RECEIPT}, ${MovementType.OPENING}) THEN ABS(sm.quantity) ELSE 0 END), 0) AS receipt_qty,
               COALESCE(SUM(CASE WHEN sm.created_at >= ${period.startUtc} AND sm.created_at < ${period.endExclusiveUtc}
                 AND sm.movement_type = ${MovementType.ISSUE} THEN ABS(sm.quantity) ELSE 0 END), 0) AS issue_qty,
               COALESCE(SUM(CASE WHEN sm.created_at >= ${period.startUtc} AND sm.created_at < ${period.endExclusiveUtc}
                 AND sm.movement_type = ${MovementType.RETURN} THEN ABS(sm.quantity) ELSE 0 END), 0) AS return_qty,
               COALESCE(SUM(CASE WHEN sm.created_at >= ${period.startUtc} AND sm.created_at < ${period.endExclusiveUtc}
                 AND sm.movement_type = ${MovementType.ADJUSTMENT} THEN sm.quantity ELSE 0 END), 0) AS adjustment_qty,
               COALESCE(SUM(CASE WHEN sm.created_at >= ${period.startUtc} AND sm.created_at < ${period.endExclusiveUtc}
                 THEN sm.quantity ELSE 0 END), 0) AS net_change,
               COALESCE(SUM(CASE WHEN sm.created_at >= ${period.endExclusiveUtc} THEN sm.quantity ELSE 0 END), 0) AS post_period_net_change,
               COALESCE(SUM(sm.quantity), 0) AS all_time_movement_net
        FROM inventory_items i
        INNER JOIN part_categories c ON c.id = i.part_category_id
        LEFT JOIN system_catalogs b ON b.id = i.brand_id
        LEFT JOIN stock_movements sm ON sm.item_id = i.id
        WHERE i.is_active = 1
        GROUP BY i.id, i.sku, b.name, c.name, i.on_hand
      `);
      const movementByItem = movementRows.map((row) => ({
        itemId: row.item_id,
        sku: row.sku,
        name: formatInventoryItemName(row.category_name, row.brand_name),
        categoryId: row.category_id,
        categoryName: row.category_name,
        issuedQuantity: asNumber(row.issued_qty),
        returnedQuantity: asNumber(row.returned_qty),
        netIssuedQuantity: asNumber(row.issued_qty) - asNumber(row.returned_qty),
        netIssuedCost: asNumber(row.issued_cost) - asNumber(row.returned_cost),
        receivedQuantity: asNumber(row.received_qty),
      })).sort((left, right) => query.sortDir === 'asc'
        ? left.netIssuedQuantity - right.netIssuedQuantity
        : right.netIssuedQuantity - left.netIssuedQuantity);

      const periodLedgerSummary = periodLedgerRows.map((row) => calculatePeriodLedgerRow({
        itemId: row.item_id,
        sku: row.sku,
        name: formatInventoryItemName(row.category_name, row.brand_name),
        onHand: asNumber(row.on_hand),
        receiptQty: asNumber(row.receipt_qty),
        issueQty: asNumber(row.issue_qty),
        returnQty: asNumber(row.return_qty),
        adjustmentQty: asNumber(row.adjustment_qty),
        netChange: asNumber(row.net_change),
        postPeriodNetChange: asNumber(row.post_period_net_change),
        allTimeMovementNet: asNumber(row.all_time_movement_net),
      }));
      const totalPages = Math.max(1, Math.ceil(itemCount / limit));
      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        snapshot: {
          totalActiveSkus: asNumber(snapshot?.total_skus),
          lowStockCount: asNumber(snapshot?.low_stock_count),
          outOfStockCount: asNumber(snapshot?.out_of_stock_count),
          estimatedCostValue: asNumber(snapshot?.estimated_value),
        },
        items: items.map((item) => ({
          id: item.id,
          sku: item.sku,
          name: formatInventoryItemName(item.part_category.name, item.brand?.name),
          categoryId: item.part_category.id,
          categoryName: item.part_category.name,
          onHand: item.on_hand,
          reorderLevel: item.reorder_level,
          deficit: Math.max(item.reorder_level - item.on_hand, 0),
          averageCost: asNumber(item.average_cost),
          estimatedValue: item.on_hand * asNumber(item.average_cost),
        })),
        itemMeta: { page: query.page, limit, total: itemCount, totalPages },
        movementSummary: {
          issuedQuantity: movementByItem.reduce((sum, row) => sum + row.issuedQuantity, 0),
          returnedQuantity: movementByItem.reduce((sum, row) => sum + row.returnedQuantity, 0),
          netIssuedQuantity: movementByItem.reduce((sum, row) => sum + row.netIssuedQuantity, 0),
          netIssuedCost: movementByItem.reduce((sum, row) => sum + row.netIssuedCost, 0),
          receivedQuantity: movementByItem.reduce((sum, row) => sum + row.receivedQuantity, 0),
        },
        periodLedgerSummary,
        topConsumedItems: movementByItem.slice(0, limit),
      };
    };
    return options?.exportLimit
      ? loadReport()
      : withReportCache('inventory', query, Math.min(ttl, INVENTORY_TTL_SECONDS), loadReport);
  }
}

export const inventoryReportService = new InventoryReportService();

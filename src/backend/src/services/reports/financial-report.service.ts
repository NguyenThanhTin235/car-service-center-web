import { InvoiceStatus, PaymentStatus, Prisma, QuotationStatus } from '@prisma/client';
import prisma from '../../utils/prisma';
import { financialReportQuerySchema, validateReportQuery, type ReportQuery } from '../../dtos/report-v2.dto';
import { formatVnBucketKey, parseReportDateRange, type ReportGranularity } from './report-date.util';
import { reportCacheTtl, withReportCache } from './report-cache.util';
import { calculateRate } from './report-calculation.util';

type FinancialQuery = ReportQuery & { basis: 'cash' | 'accrual'; sortBy: string };
type RevenuePoint = { date: string; revenue: number; invoiceCount: number };
type RevenueAggregate = { totalRevenue: number; invoiceCount: number; series: RevenuePoint[] };

function asNumber(value: unknown): number {
  return Number(value ?? 0);
}

export function aggregateRevenueSeries(dailySeries: RevenuePoint[], granularity: ReportGranularity): RevenuePoint[] {
  if (granularity === 'day') return dailySeries;
  const buckets = new Map<string, RevenuePoint>();
  for (const point of dailySeries) {
    const key = granularity === 'month'
      ? point.date.slice(0, 7)
      : formatVnBucketKey(new Date(`${point.date}T00:00:00+07:00`), 'week');
    const bucket = buckets.get(key) ?? { date: key, revenue: 0, invoiceCount: 0 };
    bucket.revenue += point.revenue;
    bucket.invoiceCount += point.invoiceCount;
    buckets.set(key, bucket);
  }
  return Array.from(buckets.values()).sort((left, right) => left.date.localeCompare(right.date));
}

async function queryRevenueByLineType(
  startUtc: Date,
  endExclusiveUtc: Date,
  basis: 'cash' | 'accrual'
): Promise<Array<{ lineType: string; totalAmount: number; lineCount: number }>> {
  const rows = basis === 'cash'
    ? await prisma.$queryRaw<Array<{ line_type: string; total_amount: Prisma.Decimal | number; line_count: bigint | number }>>(Prisma.sql`
        SELECT il.line_type, SUM(il.amount) AS total_amount, COUNT(il.id) AS line_count
        FROM invoice_lines il
        INNER JOIN invoices i ON i.id = il.invoice_id
        WHERE i.status = ${InvoiceStatus.PAID}
          AND ((i.paid_at >= ${startUtc} AND i.paid_at < ${endExclusiveUtc})
            OR (i.paid_at IS NULL AND i.issued_at >= ${startUtc} AND i.issued_at < ${endExclusiveUtc}))
        GROUP BY il.line_type
        ORDER BY il.line_type ASC
      `)
    : await prisma.$queryRaw<Array<{ line_type: string; total_amount: Prisma.Decimal | number; line_count: bigint | number }>>(Prisma.sql`
        SELECT il.line_type, SUM(il.amount) AS total_amount, COUNT(il.id) AS line_count
        FROM invoice_lines il
        INNER JOIN invoices i ON i.id = il.invoice_id
        WHERE i.status IN (${InvoiceStatus.ISSUED}, ${InvoiceStatus.PAID})
          AND i.issued_at >= ${startUtc} AND i.issued_at < ${endExclusiveUtc}
        GROUP BY il.line_type
        ORDER BY il.line_type ASC
      `);
  return rows.map((row) => ({
    lineType: row.line_type,
    totalAmount: asNumber(row.total_amount),
    lineCount: asNumber(row.line_count),
  }));
}

async function queryDailyPaymentReconciliation(startUtc: Date, endExclusiveUtc: Date) {
  const rows = await prisma.$queryRaw<Array<{
    date_key: string;
    cash: Prisma.Decimal | number;
    card: Prisma.Decimal | number;
    qr_transfer: Prisma.Decimal | number;
  }>>(Prisma.sql`
    SELECT DATE_FORMAT(DATE_ADD(p.paid_at, INTERVAL 7 HOUR), '%Y-%m-%d') AS date_key,
           SUM(CASE WHEN p.payment_method = 'CASH' THEN p.amount ELSE 0 END) AS cash,
           SUM(CASE WHEN p.payment_method = 'CARD' THEN p.amount ELSE 0 END) AS card,
           SUM(CASE WHEN p.payment_method = 'QR_TRANSFER' THEN p.amount ELSE 0 END) AS qr_transfer
    FROM payments p
    WHERE p.status = ${PaymentStatus.SUCCESS}
      AND p.paid_at >= ${startUtc} AND p.paid_at < ${endExclusiveUtc}
    GROUP BY date_key
    ORDER BY date_key ASC
  `);
  return rows.map((row) => {
    const cash = asNumber(row.cash);
    const card = asNumber(row.card);
    const qrTransfer = asNumber(row.qr_transfer);
    return { date: row.date_key, cash, card, qrTransfer, total: cash + card + qrTransfer };
  });
}

async function queryRevenue(
  startUtc: Date,
  endExclusiveUtc: Date,
  basis: 'cash' | 'accrual',
  granularity: ReportGranularity
): Promise<RevenueAggregate> {
  const rows = basis === 'cash'
    ? await prisma.$queryRaw<Array<{ date_key: string; total_revenue: Prisma.Decimal | number; invoice_count: bigint | number }>>(Prisma.sql`
        SELECT DATE_FORMAT(DATE_ADD(COALESCE(i.paid_at, i.issued_at), INTERVAL 7 HOUR), '%Y-%m-%d') AS date_key,
               SUM(i.total_amount) AS total_revenue,
               COUNT(i.id) AS invoice_count
        FROM invoices i
        WHERE i.status = ${InvoiceStatus.PAID}
          AND ((i.paid_at >= ${startUtc} AND i.paid_at < ${endExclusiveUtc})
            OR (i.paid_at IS NULL AND i.issued_at >= ${startUtc} AND i.issued_at < ${endExclusiveUtc}))
        GROUP BY date_key
        ORDER BY date_key ASC
      `)
    : await prisma.$queryRaw<Array<{ date_key: string; total_revenue: Prisma.Decimal | number; invoice_count: bigint | number }>>(Prisma.sql`
        SELECT DATE_FORMAT(DATE_ADD(i.issued_at, INTERVAL 7 HOUR), '%Y-%m-%d') AS date_key,
               SUM(i.total_amount) AS total_revenue,
               COUNT(i.id) AS invoice_count
        FROM invoices i
        WHERE i.status IN (${InvoiceStatus.ISSUED}, ${InvoiceStatus.PAID})
          AND i.issued_at >= ${startUtc} AND i.issued_at < ${endExclusiveUtc}
        GROUP BY date_key
        ORDER BY date_key ASC
      `);

  const dailySeries = rows.map((row) => ({
    date: row.date_key,
    revenue: asNumber(row.total_revenue),
    invoiceCount: asNumber(row.invoice_count),
  }));
  const series = aggregateRevenueSeries(dailySeries, granularity);
  return {
    totalRevenue: series.reduce((sum, row) => sum + row.revenue, 0),
    invoiceCount: series.reduce((sum, row) => sum + row.invoiceCount, 0),
    series,
  };
}

class FinancialReportService {
  async getFinancialReport(input: unknown, options?: { exportLimit?: number }) {
    const query = validateReportQuery<FinancialQuery>(financialReportQuerySchema, input);
    const limit = options?.exportLimit
      ? Math.min(5000, Math.max(1, Math.floor(options.exportLimit)))
      : query.limit;
    const period = parseReportDateRange(query.startDate, query.endDate);
    const ttl = reportCacheTtl('financial', period.isClosedHistorical);
    const loadReport = async () => {
      const [revenue, unpaidAggregate, unpaidCount, unpaidRows, paymentGroups, quotationGroups, revenueByLineType, dailyPaymentReconciliation] = await Promise.all([
        queryRevenue(period.startUtc, period.endExclusiveUtc, query.basis, query.granularity),
        prisma.invoice.aggregate({
          where: { status: InvoiceStatus.ISSUED, amount_due: { gt: 0 } },
          _sum: { amount_due: true },
        }),
        prisma.invoice.count({ where: { status: InvoiceStatus.ISSUED, amount_due: { gt: 0 } } }),
        prisma.invoice.findMany({
          where: { status: InvoiceStatus.ISSUED, amount_due: { gt: 0 } },
          select: { id: true, invoice_number: true, work_order_id: true, amount_due: true, issued_at: true },
          orderBy: query.sortBy === 'amountDue'
            ? [{ amount_due: query.sortDir }, { id: 'asc' }]
            : [{ issued_at: 'asc' }, { id: 'asc' }],
          skip: (query.page - 1) * limit,
          take: limit,
        }),
        prisma.payment.groupBy({
          by: ['payment_method'],
          where: {
            status: PaymentStatus.SUCCESS,
            paid_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
          },
          _sum: { amount: true },
          _count: { id: true },
        }),
        prisma.quotation.groupBy({
          by: ['status'],
          where: {
            created_at: { gte: period.startUtc, lt: period.endExclusiveUtc },
            status: { in: [QuotationStatus.APPROVED, QuotationStatus.REJECTED] },
          },
          _count: { id: true },
        }),
        queryRevenueByLineType(period.startUtc, period.endExclusiveUtc, query.basis),
        queryDailyPaymentReconciliation(period.startUtc, period.endExclusiveUtc),
      ]);

      const approved = quotationGroups.find((row) => row.status === QuotationStatus.APPROVED)?._count.id ?? 0;
      const rejected = quotationGroups.find((row) => row.status === QuotationStatus.REJECTED)?._count.id ?? 0;
      const aov = revenue.invoiceCount > 0 ? revenue.totalRevenue / revenue.invoiceCount : null;
      const totalPages = Math.max(1, Math.ceil(unpaidCount / limit));
      const now = new Date();
      const receivables = unpaidRows.map((row) => {
        const ageDays = row.issued_at ? Math.max(0, Math.floor((now.getTime() - row.issued_at.getTime()) / 86_400_000)) : null;
        const ageBucket = ageDays === null ? 'unknown' : ageDays <= 7 ? '0-7d' : ageDays <= 30 ? '8-30d' : '31d+';
        return {
          invoiceId: row.id,
          invoiceNumber: row.invoice_number,
          workOrderId: row.work_order_id,
          amountDue: asNumber(row.amount_due),
          issuedAt: row.issued_at?.toISOString() ?? null,
          ageDays,
          ageBucket,
        };
      });

      let comparison: null | { previousRevenue: number; deltaAmount: number; deltaPercent: number | null } = null;
      if (query.compare === 'previous') {
        const previous = await queryRevenue(period.previousPeriod.startUtc, period.previousPeriod.endExclusiveUtc, query.basis, query.granularity);
        comparison = {
          previousRevenue: previous.totalRevenue,
          deltaAmount: revenue.totalRevenue - previous.totalRevenue,
          deltaPercent: calculateRate(revenue.totalRevenue - previous.totalRevenue, previous.totalRevenue),
        };
      }

      return {
        period: { startDate: period.startDate, endDate: period.endDate, timezone: period.timezone },
        basis: query.basis,
        generatedAt: new Date().toISOString(),
        revenue: {
          total: revenue.totalRevenue,
          paidInvoiceCount: revenue.invoiceCount,
          averageOrderValue: aov,
          series: revenue.series,
          comparison,
        },
        quotations: {
          approvedCount: approved,
          rejectedCount: rejected,
          decidedCount: approved + rejected,
          approvalRate: calculateRate(approved, approved + rejected),
        },
        receivables: {
          openInvoiceCount: unpaidCount,
          amountDue: asNumber(unpaidAggregate._sum.amount_due),
          rows: receivables,
          meta: { page: query.page, limit, total: unpaidCount, totalPages },
        },
        paymentMethodMix: paymentGroups.map((row) => ({
          paymentMethod: row.payment_method,
          totalAmount: asNumber(row._sum.amount),
          paymentCount: row._count.id,
        })),
        revenueByLineType,
        dailyPaymentReconciliation,
      };
    };
    return options?.exportLimit ? loadReport() : withReportCache('financial', query, ttl, loadReport);
  }
}

export const financialReportService = new FinancialReportService();

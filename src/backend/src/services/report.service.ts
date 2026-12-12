import prisma from '../utils/prisma';
import { InvoiceStatus } from '@prisma/client';

type ReportType = 'revenue' | 'services' | 'inventory';

class ReportService {
  async getOperationalReport(type: ReportType, start?: string, end?: string) {
    switch (type) {
      case 'revenue':   return this.getRevenueReport(start, end);
      case 'services':  return this.getServicesReport(start, end);
      case 'inventory': return this.getInventoryReport();
      default: throw new Error('Loai bao cao khong hop le');
    }
  }

  private parseDateRange(start?: string, end?: string): { startDate: Date; endDate: Date } {
    const startDate = start ? new Date(start) : this.defaultStartDate();
    const endDate = end ? new Date(end) : new Date();
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new Error('Khoảng thời gian không hợp lệ. Định dạng ngày không đúng.');
    }
    endDate.setHours(23, 59, 59, 999);
    if (startDate > endDate) {
      throw new Error(
        'Khoảng thời gian không hợp lệ. Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.'
      );
    }
    return { startDate, endDate };
  }

  private async getRevenueReport(start?: string, end?: string) {
    const { startDate, endDate } = this.parseDateRange(start, end);

    if (typeof prisma.$queryRaw === 'function') {
      const rows = await prisma.$queryRaw<
        Array<{ date_key: string; total_revenue: unknown; inv_count: bigint | number }>
      >`SELECT DATE_FORMAT(CONVERT_TZ(issued_at, '+00:00', '+07:00'), '%Y-%m-%d') AS date_key, COALESCE(SUM(total_amount), 0) AS total_revenue, COUNT(*) AS inv_count FROM invoices WHERE status = 'PAID' AND issued_at IS NOT NULL AND issued_at >= ${startDate} AND issued_at <= ${endDate} GROUP BY date_key ORDER BY date_key ASC`;

      const data = rows.map((r) => ({
        date: String(r.date_key),
        totalRevenue: Number(r.total_revenue || 0),
        count: Number(r.inv_count || 0),
      }));
      const totalRevenue = data.reduce((sum, d) => sum + d.totalRevenue, 0);
      const totalInvoices = data.reduce((sum, d) => sum + d.count, 0);
      return {
        type: 'revenue',
        period: { start: startDate.toISOString(), end: endDate.toISOString() },
        data,
        summary: { totalRevenue, totalInvoices },
      };
    }

    const invoices = await prisma.invoice.findMany({
      where: { status: InvoiceStatus.PAID, issued_at: { gte: startDate, lte: endDate } },
      select: { id: true, invoice_number: true, total_amount: true, issued_at: true },
      orderBy: { issued_at: 'asc' },
    });

    const byDate: Record<string, { date: string; totalRevenue: number; count: number }> = {};
    for (const inv of invoices) {
      if (!inv.issued_at) continue;
      const dateKey = inv.issued_at.toISOString().slice(0, 10);
      if (!byDate[dateKey]) byDate[dateKey] = { date: dateKey, totalRevenue: 0, count: 0 };
      byDate[dateKey].totalRevenue += Number(inv.total_amount);
      byDate[dateKey].count += 1;
    }

    const data = Object.values(byDate);
    const totalRevenue = invoices.reduce((sum: number, i) => sum + Number(i.total_amount), 0);
    return {
      type: 'revenue', period: { start: startDate.toISOString(), end: endDate.toISOString() },
      data, summary: { totalRevenue, totalInvoices: invoices.length },
    };
  }

  private async getServicesReport(start?: string, end?: string) {
    const { startDate, endDate } = this.parseDateRange(start, end);

    const grouped = await prisma.woService.groupBy({
      by: ['service_id'],
      where: { work_order: { created_at: { gte: startDate, lte: endDate } }, service_id: { not: null } },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    const serviceIds = grouped.map((g) => g.service_id).filter((id): id is number => id !== null);
    const services = await prisma.service.findMany({ where: { id: { in: serviceIds } }, select: { id: true, name: true } });
    const serviceMap = new Map(services.map((s) => [s.id, s.name]));

    const data = grouped.map((g) => ({
      serviceId: g.service_id,
      serviceName: g.service_id ? (serviceMap.get(g.service_id) ?? 'Khong ro') : 'Khong ro',
      count: g._count.id,
    }));

    return {
      type: 'services', period: { start: startDate.toISOString(), end: endDate.toISOString() },
      data, summary: { totalWorkOrders: data.reduce((s: number, d) => s + d.count, 0) },
    };
  }

  private async getInventoryReport() {
    if (typeof prisma.$queryRaw === 'function') {
      const rows = await prisma.$queryRaw<
        Array<{
          id: number;
          sku: string;
          category_name: string;
          brand_name: string | null;
          on_hand: number;
          reorder_level: number;
        }>
      >`SELECT ii.id, ii.sku, pc.name AS category_name, sc.name AS brand_name, ii.on_hand, ii.reorder_level FROM inventory_items ii INNER JOIN part_categories pc ON pc.id = ii.part_category_id LEFT JOIN system_catalogs sc ON sc.id = ii.brand_id WHERE ii.is_active = 1 AND ii.on_hand <= ii.reorder_level ORDER BY ii.on_hand ASC`;

      const data = rows.map((item) => ({
        id: Number(item.id),
        sku: item.sku,
        name: item.brand_name ? `${item.category_name} - ${item.brand_name}` : item.category_name,
        categoryName: item.category_name,
        onHand: Number(item.on_hand),
        reorderLevel: Number(item.reorder_level),
        deficit: Number(item.reorder_level) - Number(item.on_hand),
      }));

      return { type: 'inventory', period: null, data, summary: { lowStockCount: data.length } };
    }

    const lowStockItems = await prisma.inventoryItem.findMany({
      where: { is_active: true },
      include: { part_category: { select: { name: true, code: true } }, brand: { select: { name: true } } },
      orderBy: { on_hand: 'asc' },
    });

    const filtered = lowStockItems.filter((item) => item.on_hand <= item.reorder_level);
    const data = filtered.map((item) => ({
      id: item.id, sku: item.sku,
      name: item.brand ? `${item.part_category.name} - ${item.brand.name}` : item.part_category.name,
      categoryName: item.part_category.name,
      onHand: item.on_hand, reorderLevel: item.reorder_level,
      deficit: item.reorder_level - item.on_hand,
    }));

    return { type: 'inventory', period: null, data, summary: { lowStockCount: data.length } };
  }

  private defaultStartDate(): Date {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  }
}

export const reportService = new ReportService();

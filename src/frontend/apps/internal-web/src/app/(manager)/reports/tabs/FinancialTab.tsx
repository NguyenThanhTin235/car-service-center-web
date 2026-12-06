'use client';

import { RevenueBarChart } from '../components/ReportsCharts';
import { ReportKpiCard } from '../components/ReportKpiCard';
import { formatAgeBucket, formatLineType, formatPaymentMethod } from '../reportLabels';
import type { FinancialData } from '../types';

const number = new Intl.NumberFormat('vi-VN');
const money = (value: number) => `${number.format(Math.round(value))} ₫`;
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5';

export function FinancialTab({ data }: { data: FinancialData }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReportKpiCard label="Doanh thu trong kỳ" value={money(data.revenue.total)} detail={data.basis === 'cash' ? 'Theo tiền đã thu' : 'Theo hóa đơn đã phát hành'} icon="payments" tone="success" highlight="navy" />
        <ReportKpiCard label="Hóa đơn ghi nhận" value={number.format(data.revenue.paidInvoiceCount)} icon="receipt_long" tone="primary" highlight="blue" />
        <ReportKpiCard label="Giá trị đơn trung bình" value={data.revenue.averageOrderValue === null ? '—' : money(data.revenue.averageOrderValue)} icon="trending_up" highlight="silver" />
        <ReportKpiCard label="Còn phải thu" value={money(data.receivables.amountDue)} detail={`${number.format(data.receivables.openInvoiceCount)} hóa đơn`} icon="account_balance_wallet" tone="warning" highlight="obsidian" />
      </div>

      <section className={panel}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="font-semibold text-slate-900 dark:text-white">Doanh thu theo kỳ</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tổng hợp theo {data.revenue.series.length ? (data.revenue.series[0].date.length === 7 ? 'tháng' : 'ngày / tuần') : 'khoảng ngày'}.</p></div>
        </div>
        <RevenueBarChart data={data.revenue.series.map((row) => ({ date: row.date, totalRevenue: row.revenue, count: row.invoiceCount }))} />
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <section className={panel}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Phương thức thanh toán</h2>
          {data.paymentMethodMix.length === 0 ? <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Chưa ghi nhận khoản thu theo phương thức trong kỳ.</p> : (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {data.paymentMethodMix.map((payment) => <li key={payment.paymentMethod} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="text-slate-900 dark:text-white">{formatPaymentMethod(payment.paymentMethod)}</span>
                <span className="text-right"><strong className="block font-mono tabular-nums">{money(payment.totalAmount)}</strong><small className="text-slate-500 dark:text-slate-400">{number.format(payment.paymentCount)} giao dịch</small></span>
              </li>)}
            </ul>
          )}
          <div className="mt-4 border-t border-slate-200 dark:border-slate-800 pt-4 text-sm text-slate-500 dark:text-slate-400">Duyệt báo giá: <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{data.quotations.approvalRate === null ? '—' : `${number.format(data.quotations.approvalRate)}%`}</strong></div>
        </section>

        <section className={panel}>
          <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900 dark:text-white">Hóa đơn chờ thu</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ưu tiên rà soát các khoản đã quá hạn lâu.</p></div><span className="rounded-md bg-amber-100 dark:bg-amber-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-900 dark:text-white">{number.format(data.receivables.meta.total)} HĐ</span></div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Hóa đơn</th><th className="px-3 py-2.5">Lệnh sửa chữa</th><th className="px-3 py-2.5">Tuổi nợ</th><th className="px-3 py-2.5 text-right">Còn phải thu</th></tr></thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data.receivables.rows.map((row) => <tr key={row.invoiceId} className="hover:bg-slate-50 dark:hover:bg-slate-800/60"><td className="px-3 py-3 font-medium">{row.invoiceNumber}</td><td className="px-3 py-3 text-slate-500 dark:text-slate-400">Lệnh #{row.workOrderId}</td><td className="px-3 py-3">{formatAgeBucket(row.ageBucket)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{money(row.amountDue)}</td></tr>)}
                {data.receivables.rows.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Không có hóa đơn đang chờ thu.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={panel}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Cơ cấu hạng mục hóa đơn (trước chiết khấu)</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Tổng giá trị dòng hóa đơn trước chiết khấu cấp hóa đơn; không phân bổ ngược chiết khấu theo từng dòng.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[360px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800/80 dark:text-slate-400"><tr><th className="px-3 py-2">Loại hạng mục</th><th className="px-3 py-2 text-right">Số dòng</th><th className="px-3 py-2 text-right">Giá trị dòng</th></tr></thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {(data.revenueByLineType ?? []).map((row) => <tr key={row.lineType}><td className="px-3 py-2.5">{formatLineType(row.lineType)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.lineCount)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{money(row.totalAmount)}</td></tr>)}
                {(!data.revenueByLineType || data.revenueByLineType.length === 0) && <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">Chưa có dòng hóa đơn trong kỳ.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className={panel}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Đối soát tiền thu theo ngày</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Tổng tiền từ giao dịch thanh toán thành công, theo ngày GMT+7 và phương thức ghi nhận.</p>
          <div className="mt-3 max-h-72 overflow-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"><tr><th className="px-3 py-2">Ngày</th><th className="px-3 py-2 text-right">Tiền mặt</th><th className="px-3 py-2 text-right">Thẻ</th><th className="px-3 py-2 text-right">QR</th><th className="px-3 py-2 text-right">Tổng</th></tr></thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {(data.dailyPaymentReconciliation ?? []).map((row) => <tr key={row.date}><td className="px-3 py-2.5 font-mono">{row.date}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{money(row.cash)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{money(row.card)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{money(row.qrTransfer)}</td><td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">{money(row.total)}</td></tr>)}
                {(!data.dailyPaymentReconciliation || data.dailyPaymentReconciliation.length === 0) && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">Chưa có thanh toán thành công trong kỳ.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

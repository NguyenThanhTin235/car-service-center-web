'use client';

import { ServicesBarChart } from '../components/ReportsCharts';
import { ReportKpiCard } from '../components/ReportKpiCard';
import { formatWorkOrderStatus } from '../reportLabels';
import type { OperationsData } from '../types';

const number = new Intl.NumberFormat('vi-VN');
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5';

export function OperationsTab({ data }: { data: OperationsData }) {
  const { services, workshop, workforce } = data;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ReportKpiCard label="Lệnh hoàn tất" value={number.format(workshop.completedWorkOrders)} icon="task_alt" tone="success" highlight="navy" />
        <ReportKpiCard label="Chu kỳ sửa chữa TB" value={workshop.cycleTimeHours === null ? '—' : `${number.format(workshop.cycleTimeHours)} giờ`} detail={`${workshop.cycleTimeCoverage.measuredCount} / ${workshop.cycleTimeCoverage.totalCompletedCount} lệnh có mốc`} icon="schedule" highlight="blue" />
        <ReportKpiCard label="Dịch vụ đã ghi nhận" value={number.format(services.totalServiceCount)} icon="build" tone="primary" highlight="silver" />
      </div>
      {workforce.jobCoverage.unassignedCompletedJobs > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/50 px-4 py-3 text-sm text-slate-900 dark:text-white">{number.format(workforce.jobCoverage.unassignedCompletedJobs)} công việc hoàn tất chưa có kỹ thuật viên được phân công; không tính vào năng suất theo kỹ thuật viên.</p>}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={panel}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Luồng công việc tại xưởng</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Số lệnh theo trạng thái hiện tại.</p>
          {workshop.funnel.length === 0 ? <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Chưa có lệnh sửa chữa trong kỳ.</p> : <ul className="mt-4 space-y-3">{workshop.funnel.map((item) => <li key={item.status} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm"><span className="truncate text-slate-900 dark:text-white">{formatWorkOrderStatus(item.status)}</span><span className="font-mono font-semibold tabular-nums">{number.format(item.count)}</span><div className="col-span-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, (item.count / Math.max(...workshop.funnel.map((row) => row.count), 1)) * 100)}%` }} /></div></li>)}</ul>}
        </section>
        <section className={panel}>
          <div><h2 className="font-semibold text-slate-900 dark:text-white">Dịch vụ được thực hiện</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{number.format(services.totalServiceCount)} lượt · {services.meta.total} nhóm dịch vụ</p></div>
          {services.rows.length === 0 ? <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Chưa ghi nhận dịch vụ trong kỳ.</p> : <ServicesBarChart data={services.rows.map((row, index) => ({ serviceId: row.serviceId ?? -index - 1, serviceName: row.serviceName, count: row.count }))} />}
        </section>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={panel}>
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900 dark:text-white">Tải nhân sự kỹ thuật</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Phân bổ giờ thực tế theo giờ ước tính; đồng chia khi thiếu trọng số.</p></div><span className="text-xs text-slate-500 dark:text-slate-400">{workforce.jobCoverage.jobsWithActualHours}/{workforce.jobCoverage.completedJobCount} có giờ thực tế</span></div>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead className="bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Kỹ thuật viên</th><th className="px-3 py-2.5 text-right">Công việc</th><th className="px-3 py-2.5 text-right">Giờ</th><th className="px-3 py-2.5 text-right">Đồng chia</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{workforce.technicians.map((row) => <tr key={row.technicianId}><td className="px-3 py-3 font-medium">{row.technicianName}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(row.completedJobs)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(row.actualHours)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(row.equalSplitFallbackCount)}</td></tr>)}{workforce.technicians.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Chưa có dữ liệu phân công.</td></tr>}</tbody></table></div>
        </section>
        <section className={panel}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Tải công việc cố vấn</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Lệnh hoàn tất trong kỳ và lệnh đang mở.</p>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[400px] text-left text-sm"><thead className="bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Cố vấn</th><th className="px-3 py-2.5 text-right">Hoàn tất</th><th className="px-3 py-2.5 text-right">Đang mở</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{workforce.advisors.map((row) => <tr key={row.advisorId}><td className="px-3 py-3 font-medium">{row.advisorName}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(row.completedWorkOrders)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(row.activeWorkOrders)}</td></tr>)}{workforce.advisors.length === 0 && <tr><td colSpan={3} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Chưa có dữ liệu cố vấn.</td></tr>}</tbody></table></div>
        </section>
      </div>
    </div>
  );
}

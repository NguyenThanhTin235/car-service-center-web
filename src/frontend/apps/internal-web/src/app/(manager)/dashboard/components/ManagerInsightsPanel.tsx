'use client';

import { useState } from 'react';

interface WorkforcePerson {
  employeeId?: number;
  userId?: number;
  fullName: string;
  activeJobs?: number;
  activeWos?: number;
}

type Props = {
  workforce?: {
    technicians?: WorkforcePerson[];
    advisors?: WorkforcePerson[];
    unassignedJobsCount?: number;
  };
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
};

export function ManagerInsightsPanel({ workforce = {}, isLoading, error, onRetry }: Props) {
  const [staffType, setStaffType] = useState<'technicians' | 'advisors'>('technicians');
  const list = (staffType === 'technicians' ? workforce.technicians : workforce.advisors) || [];

  return (
    <section className="rounded-2xl border border-[#0043ad] bg-[#0050cd] p-5 text-white shadow-md shadow-[#0050cd]/20">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Tải nhân sự</h2>
          <p className="mt-0.5 text-xs text-blue-100">Phân bổ công việc KTV và Cố vấn trong kỳ</p>
        </div>
        <span className="material-symbols-outlined text-[20px] text-blue-200" aria-hidden="true">
          groups
        </span>
      </header>

      {isLoading ? (
        <div className="mt-4 space-y-3" aria-label="Đang tải hiệu suất">
          <div className="h-8 animate-pulse rounded bg-white/15" />
          <div className="h-16 animate-pulse rounded bg-white/10" />
          <div className="h-16 animate-pulse rounded bg-white/10" />
        </div>
      ) : error ? (
        <div role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-500/20 p-4 text-xs text-rose-100">
          {error}{' '}
          <button type="button" onClick={onRetry} className="font-semibold underline text-white">
            Thử lại
          </button>
        </div>
      ) : (
        <div className="pt-4">
          <div className="flex gap-1 rounded-lg bg-[#091d3e]/40 p-1">
            {(['technicians', 'advisors'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setStaffType(type)}
                aria-pressed={staffType === type}
                className={`min-h-8 flex-1 rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer ${
                  staffType === type
                    ? 'bg-white text-[#0050cd] shadow-xs'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                {type === 'technicians' ? 'Kỹ thuật viên' : 'Cố vấn (SA)'}
              </button>
            ))}
          </div>

          {Number(workforce.unassignedJobsCount) > 0 && (
            <p className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/20 px-3 py-2 text-xs font-medium text-amber-100">
              {workforce.unassignedJobsCount} công việc chưa phân công KTV.
            </p>
          )}

          {list.length ? (
            <ul className="mt-3 space-y-2">
              {list.slice(0, 6).map((person) => {
                const active = Number(person.activeJobs ?? person.activeWos) || 0;
                return (
                  <li
                    key={person.employeeId ?? person.userId}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-white">
                      {person.fullName}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        active >= 4
                          ? 'bg-amber-300 text-slate-950'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      {active} đang mở
                    </span>
                    <span className="w-16 text-right text-[10px] font-medium text-blue-100 tabular-nums">
                      {(person as { completedInPeriod?: number }).completedInPeriod || 0} xong
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-8 text-center text-xs text-blue-100">Chưa có dữ liệu phân công trong kỳ.</p>
          )}
        </div>
      )}
    </section>
  );
}

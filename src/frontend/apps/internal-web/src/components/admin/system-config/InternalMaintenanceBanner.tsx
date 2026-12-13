'use client';

import React from 'react';
import Link from 'next/link';
import { useSystemMaintenanceWatch } from '@/hooks/useSystemMaintenanceWatch';

function formatCountdown(totalSeconds: number | null): string {
  if (totalSeconds === null || totalSeconds < 0) return '00:00';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const emptySubscribe = () => () => {};

export default function InternalMaintenanceBanner({ isAdmin }: { isAdmin: boolean }) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { runtime, liveSecondsToStart, liveSecondsToEnd } = useSystemMaintenanceWatch();

  if (!mounted || runtime.status === 'ONLINE' || runtime.status === 'SCHEDULED') {
    return null;
  }

  const isActive = runtime.status === 'MAINTENANCE';

  return (
    <div
      role="status"
      data-testid="internal-maintenance-banner"
      className={`mb-4 rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
        isActive
          ? 'bg-rose-50 border-rose-200 text-rose-900'
          : 'bg-amber-50 border-amber-200 text-amber-950'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`material-symbols-outlined text-[20px] shrink-0 ${
            isActive ? 'text-rose-600' : 'text-amber-600'
          }`}
          aria-hidden="true"
        >
          {isActive ? 'engineering' : 'schedule'}
        </span>
        <div className="text-xs leading-relaxed">
          {isActive ? (
            <>
              <span className="font-extrabold">Cổng khách hàng đang ở Chế độ Bảo trì. </span>
              <span>
                Phân hệ nội bộ vẫn hoạt động bình thường.
                {liveSecondsToEnd !== null && (
                  <>
                    {' '}
                    Dự kiến mở lại sau:{' '}
                    <strong className="font-mono tabular-nums">
                      {formatCountdown(liveSecondsToEnd)}
                    </strong>
                    .
                  </>
                )}
              </span>
            </>
          ) : (
            <>
              <span className="font-extrabold">Cảnh báo sắp bảo trì cổng khách hàng: </span>
              <span>
                Hệ thống sẽ tự động chuyển sang bảo trì sau{' '}
                <strong className="font-mono tabular-nums">
                  {formatCountdown(liveSecondsToStart)}
                </strong>
                . Vui lòng thông báo khách hoàn tất giao dịch đang mở.
              </span>
            </>
          )}
        </div>
      </div>

      {isAdmin && (
        <Link
          href="/system-config/maintenance"
          className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
            isActive
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-amber-600 hover:bg-amber-700 text-white'
          }`}
        >
          Quản lý bảo trì
        </Link>
      )}
    </div>
  );
}

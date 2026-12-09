'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { usePermission } from '@/hooks/usePermission';

function WorkspaceSkeleton() {
  return (
    <div className="space-y-6 p-1" aria-busy="true" aria-label="Đang tải không gian làm việc">
      <div className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-white border border-slate-200/80 p-4 space-y-3">
        <div className="h-8 w-56 rounded-lg bg-slate-100 animate-pulse" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-11 rounded-xl bg-slate-100/80 animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export default function AuthGuard({
  children,
  allowedRoles,
  requiredPermissions,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
  requiredPermissions?: string[];
}) {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { hasAllPermissions, isLoading: permLoading } = usePermission();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, mounted, router]);

  // Render static workspace skeleton during SSR/hydration before auth state resolves
  if (!mounted || !isAuthenticated || (requiredPermissions?.length && permLoading)) {
    return <WorkspaceSkeleton />;
  }

  let denied = false;
  if (allowedRoles && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase().trim());
    const userRoles = Array.isArray(user?.roles) ? user.roles : [];
    const hasRole = userRoles.some((r) => normalizedAllowed.includes(r.toUpperCase().trim()));
    if (!hasRole) denied = true;
  }

  if (!denied && requiredPermissions && requiredPermissions.length > 0) {
    if (!hasAllPermissions(requiredPermissions)) {
      denied = true;
    }
  }

  if (denied) {
    return (
      <div
        className="min-h-[60vh] flex items-center justify-center p-6"
        role="alert"
        aria-live="polite"
      >
        <div className="max-w-md w-full rounded-2xl bg-white border border-rose-200 p-6 text-center shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-2xl" aria-hidden="true">
              gpp_maybe
            </span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900">Không có quyền truy cập</h2>
          <p className="text-sm text-slate-600">
            Tài khoản của bạn chưa được cấp quyền truy cập khu vực này. Vui lòng quay lại trang
            làm việc phù hợp với vai trò của bạn.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => router.replace('/')}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-lg bg-[#0050cd] text-white text-sm font-medium hover:bg-[#003ea1] transition-colors"
            >
              Quay lại trang chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

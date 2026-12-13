'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import api from '@/lib/axios';
import { setCredentials, logout } from '@/store/slices/authSlice';
import { RootState } from '@/store';
import { getDashboardPathByRole } from '@/utils/roleRedirect';
import AuthSplitShell from '@/components/auth/AuthSplitShell';
import { SharedLoginView } from '@car-service-center/ui';

const DEMO_ACCOUNTS = [
  {
    role: 'Quản lý (Manager)',
    email: 'manager3@carservice.com',
    icon: 'monitoring',
    badgeClass: 'text-slate-800 bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300',
  },
  {
    role: 'Quản trị (Admin)',
    email: 'admin1@carservice.com',
    icon: 'admin_panel_settings',
    badgeClass: 'text-slate-800 bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300',
  },
  {
    role: 'Cố vấn (SA)',
    email: 'advisor5@carservice.com',
    icon: 'engineering',
    badgeClass: 'text-slate-800 bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300',
  },
  {
    role: 'Lễ tân (Desk)',
    email: 'desk9@carservice.com',
    icon: 'support_agent',
    badgeClass: 'text-slate-800 bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300',
  },
];

const INTERNAL_ROLES = ['ADMIN', 'MANAGER', 'DESK STAFF', 'SA'];

export default function LoginPage() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const dispatch = useDispatch();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    if (isAuthenticated && user) {
      const isInternalRole = user.roles?.some((r: string) => INTERNAL_ROLES.includes(r));
      if (!isInternalRole) {
        dispatch(logout());
        return;
      }
      const redirectPath = getDashboardPathByRole(user.roles);
      const timer = setTimeout(() => router.replace(redirectPath), 50);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, user, router, dispatch]);

  const isInternalRole = Boolean(
    isAuthenticated && user?.roles?.some((r: string) => INTERNAL_ROLES.includes(r))
  );

  if (mounted && isInternalRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8fc]">
        <div className="w-8 h-8 rounded-full border-2 border-slate-300 border-t-[#0050cd] animate-spin" />
      </div>
    );
  }

  return (
    <SharedLoginView
      theme="internal"
      Shell={AuthSplitShell}
      apiPost={(url, body) => api.post(url, body)}
      title="Đăng nhập hệ thống"
      subtitle="Sử dụng tài khoản nhân sự được cấp để truy cập bàn làm việc chuyên môn."
      emailLabel="Email nhân sự"
      emailPlaceholder="staff@carservice.com"
      onAuthenticated={({ user: loggedInUser, token, refreshToken }) => {
        const typedUser = loggedInUser as unknown as Parameters<typeof setCredentials>[0]['user'];
        const isInternal = typedUser.roles?.some((r) => INTERNAL_ROLES.includes(r));
        if (!isInternal) {
          return 'Tài khoản này là tài khoản Khách hàng, không có quyền truy cập Cổng Quản trị nội bộ. Vui lòng đăng nhập bằng tài khoản Quản lý / Nhân viên hoặc truy cập Cổng Khách hàng (port 3000).';
        }
        dispatch(setCredentials({ user: typedUser, token, refreshToken }));
        router.push(getDashboardPathByRole(typedUser.roles));
        return null;
      }}
      extraFormContent={({ isLocked, setEmail, setPassword }) => (
        <div className="pt-4 mt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-600 mb-2.5 text-center">
            Tài khoản demo nội bộ (<span className="font-mono">password123</span>)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" suppressHydrationWarning>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                suppressHydrationWarning
                type="button"
                disabled={isLocked}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('password123');
                }}
                className={`min-h-[44px] px-3 py-2 text-left rounded-xl border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${acc.badgeClass}`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px]">{acc.icon}</span>
                  <span>{acc.role}</span>
                </div>
                <div className="text-[11px] font-mono truncate opacity-85 mt-0.5">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    />
  );
}

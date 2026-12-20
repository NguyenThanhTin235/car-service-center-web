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
    />
  );
}

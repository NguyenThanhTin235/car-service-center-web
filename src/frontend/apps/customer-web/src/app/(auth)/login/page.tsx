'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import api from '@/lib/axios';
import { setCredentials } from '@/store/slices/authSlice';
import { RootState } from '@/store';
import { getDashboardPathByRole } from '@/utils/roleRedirect';
import { isSafeRedirectPath, PENDING_BOOKING_INTENT_KEY } from '@/components/chat/aiChatUtils';
import AuthSplitShell from '@/components/auth/AuthSplitShell';
import { SharedLoginView } from '@car-service-center/ui';

export default function LoginPage() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  const resolvePostLoginDestination = (roles: string[]) => {
    const isCustomer = roles.some((r) => r.toUpperCase() === 'CUSTOMER');
    if (isCustomer && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const redirectParam = params.get('redirect');
      if (isSafeRedirectPath(redirectParam)) {
        return redirectParam!;
      }
      if (window.sessionStorage.getItem(PENDING_BOOKING_INTENT_KEY)) {
        return '/customer/profile?tab=appointments&openBooking=1';
      }
    }
    return getDashboardPathByRole(roles);
  };

  useEffect(() => {
    if (mounted && isAuthenticated && user) {
      window.location.href = resolvePostLoginDestination(user.roles);
    }
  }, [mounted, isAuthenticated, user]);

  if (mounted && isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-ink-secondary font-medium">Đang chuyển hướng...</p>
        </div>
      </div>
    );
  }

  return (
    <SharedLoginView
      theme="customer"
      Shell={AuthSplitShell}
      apiPost={(url, body) => api.post(url, body)}
      topAction={{ href: '/register', label: 'Đăng ký' }}
      title="Đăng nhập"
      subtitle="Truy cập hồ sơ xe, đặt lịch hẹn và theo dõi tiến độ sửa chữa của bạn."
      emailLabel="Email"
      emailPlaceholder="email@domain.com"
      onAuthenticated={({ user: loggedInUser, token, refreshToken }) => {
        const typedUser = loggedInUser as unknown as Parameters<typeof setCredentials>[0]['user'];
        dispatch(setCredentials({ user: typedUser, token, refreshToken }));
        window.location.href = resolvePostLoginDestination(typedUser.roles);
        return null;
      }}
      footer={
        <div className="mt-6 pt-5 border-t border-hairline text-center text-xs text-ink-secondary">
          Chưa có tài khoản?{' '}
          <Link href="/register" className="font-semibold text-accent hover:text-accent-hover hover:underline">
            Đăng ký ngay
          </Link>
        </div>
      }
    />
  );
}

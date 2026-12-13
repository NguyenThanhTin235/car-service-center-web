'use client';

import { useSelector } from 'react-redux';
import api from '@/lib/axios';
import { RootState } from '@/store';
import { getDashboardPathByRole } from '@/utils/roleRedirect';
import AuthSplitShell from '@/components/auth/AuthSplitShell';
import { SharedRegisterView } from '@car-service-center/ui';

export default function RegisterPage() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  return (
    <SharedRegisterView
      theme="customer"
      Shell={AuthSplitShell}
      isAuthenticated={isAuthenticated}
      userRoles={user?.roles}
      getRedirectPath={getDashboardPathByRole}
      onSendOtpRegister={(payload) => api.post('/api/auth/send-otp-register', payload)}
      subtitle="Tạo tài khoản khách hàng để đặt lịch bảo dưỡng và quản lý phương tiện."
    />
  );
}

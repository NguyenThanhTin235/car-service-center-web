'use client';

import api from '@/lib/axios';
import AuthSplitShell from '@/components/auth/AuthSplitShell';
import { SharedResetPasswordView } from '@car-service-center/ui';

export default function ResetPasswordPage() {
  return (
    <SharedResetPasswordView
      theme="customer"
      Shell={AuthSplitShell}
      onSubmitReset={(payload) => api.post('/api/auth/reset-password', payload)}
    />
  );
}

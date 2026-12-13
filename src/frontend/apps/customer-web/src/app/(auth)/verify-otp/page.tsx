'use client';

import { useDispatch } from 'react-redux';
import api from '@/lib/axios';
import { setCredentials } from '@/store/slices/authSlice';
import { getDashboardPathByRole } from '@/utils/roleRedirect';
import AuthSplitShell from '@/components/auth/AuthSplitShell';
import { SharedVerifyOtpView } from '@car-service-center/ui';

export default function VerifyOtpPage() {
  const dispatch = useDispatch();

  return (
    <SharedVerifyOtpView
      theme="customer"
      Shell={AuthSplitShell}
      apiPost={(url, body) => api.post(url, body)}
      onSuccessCredentials={(payload) => dispatch(setCredentials(payload))}
      getRedirectPath={getDashboardPathByRole}
      emptyEmailRedirect="/register"
      defaultPurpose="register"
    />
  );
}

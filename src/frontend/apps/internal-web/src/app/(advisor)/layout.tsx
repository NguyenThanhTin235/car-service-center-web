import AdvisorLayout from '@/components/advisor/layout/AdvisorLayout';
import AuthGuard from '@/components/auth/AuthGuard';
import React from 'react';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRoles={['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'SERVICE_ADVISOR']}>
      <AdvisorLayout>
        {children}
      </AdvisorLayout>
    </AuthGuard>
  );
}

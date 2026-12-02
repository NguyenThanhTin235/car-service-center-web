'use client';

import React, { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/auth/AuthGuard';
import SaaSDashboardShell, {
  SaaSNavItem,
} from '@/components/layout/SaaSDashboardShell';
import { useSystemMaintenanceWatch } from '@/hooks/useSystemMaintenanceWatch';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { runtime } = useSystemMaintenanceWatch();

  const handleGlobalSearch = useCallback(
    (q: string) => router.push(`/accounts?search=${encodeURIComponent(q)}`),
    [router]
  );

  const maintenanceBadge = useMemo(() => {
    switch (runtime.status) {
      case 'MAINTENANCE':
        return 'Bảo trì';
      case 'PRE_MAINTENANCE_WARNING':
        return 'Sắp bảo trì';
      case 'SCHEDULED':
        return 'Hẹn giờ';
      default:
        return 'Hoạt động';
    }
  }, [runtime.status]);

  const navItems: SaaSNavItem[] = useMemo(
    () => [
      {
        label: 'Tổng quan hệ thống',
        href: '/admin',
        icon: 'dashboard',
      },
      {
        label: 'Tài khoản & Phân quyền',
        href: '/accounts',
        icon: 'manage_accounts',
      },
      {
        label: 'Hồ sơ Nhân viên',
        href: '/employees',
        icon: 'engineering',
      },
      {
        label: 'Quản lý Dịch vụ',
        icon: 'build_circle',
        children: [
          { label: 'Dịch vụ', href: '/services' },
          { label: 'Danh mục dịch vụ', href: '/service-categories' },
        ],
      },
      {
        label: 'Loại công việc',
        href: '/job-types',
        icon: 'work',
      },
      {
        label: 'Danh mục chung',
        href: '/catalogs',
        icon: 'category',
      },
      {
        label: 'Cấu hình hệ thống',
        icon: 'settings_suggest',
        sectionHeader: 'Hệ thống',
        urgent: runtime.status === 'MAINTENANCE' || runtime.status === 'PRE_MAINTENANCE_WARNING',
        children: [
          { label: 'Thông tin xưởng', href: '/system-config/workshop' },
          { label: 'Giao diện Website', href: '/system-config/appearance' },
          { label: 'Thiết lập đặt lịch', href: '/booking-settings' },
          { label: 'Thông báo', href: '/system-config/notifications' },
          {
            label: 'Chế độ bảo trì',
            href: '/system-config/maintenance',
            badge: maintenanceBadge,
          },
        ],
      },
      {
        label: 'Giám sát hệ thống',
        href: '/monitoring',
        icon: 'monitoring',
      },
      {
        label: 'Nhật ký hệ thống',
        href: '/audit-logs',
        icon: 'history',
      },
    ],
    [maintenanceBadge, runtime.status]
  );

  return (
    <SaaSDashboardShell
      roleTitle="Quản Trị Viên"
      roleBadge="QUẢN TRỊ"
      brandSubtitle="Phân quyền & Danh mục gốc"
      navSectionTitle="Phân hệ quản trị"
      navItems={navItems}
      telemetryItems={[]}
      defaultRoleLabel="Quản trị viên"
      defaultInitials="QT"
      searchPlaceholder="Tìm chức năng quản trị..."
      onGlobalSearch={handleGlobalSearch}
    >
      <AuthGuard allowedRoles={['ADMIN']}>{children}</AuthGuard>
    </SaaSDashboardShell>
  );
}

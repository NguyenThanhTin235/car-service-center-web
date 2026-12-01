'use client';

import React, { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/auth/AuthGuard';
import SaaSDashboardShell, {
  SaaSNavItem,
  SaaSTelemetryDotItem,
} from '@/components/layout/SaaSDashboardShell';
import { useSystemMaintenanceWatch } from '@/hooks/useSystemMaintenanceWatch';

const ADMIN_TELEMETRY_ITEMS: SaaSTelemetryDotItem[] = [
  {
    label: 'Định danh IAM',
    value: 'RBAC',
    dotColor: '#0866ff',
    href: '/accounts',
  },
  {
    label: 'Nhân sự kỹ thuật',
    value: 'HR',
    dotColor: '#38bdf8',
    href: '/employees',
  },
  {
    label: 'Bảng giá dịch vụ',
    value: '5 cỡ xe',
    dotColor: '#10b981',
    href: '/services',
  },
  {
    label: 'Chuẩn công việc',
    value: 'SLA',
    dotColor: '#f59e0b',
    href: '/job-types',
  },
  {
    label: 'Danh mục tham số',
    value: 'Chuẩn hóa',
    dotColor: '#818cf8',
    href: '/catalogs',
  },
];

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
        urgent: runtime.status === 'MAINTENANCE' || runtime.status === 'PRE_MAINTENANCE_WARNING',
        children: [
          { label: 'Thông tin xưởng', href: '/system-config/workshop' },
          { label: 'Giao diện Website', href: '/system-config/appearance' },
          { label: 'Lịch hẹn & Tiếp nhận', href: '/booking-settings' },
          { label: 'Thông báo tự động', href: '/system-config/notifications' },
          {
            label: 'Chế độ bảo trì',
            href: '/system-config/maintenance',
            badge: maintenanceBadge,
          },
        ],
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
      telemetryTitle="Trạng thái hạ tầng"
      telemetryItems={ADMIN_TELEMETRY_ITEMS}
      defaultRoleLabel="Quản trị viên"
      defaultInitials="QT"
      searchPlaceholder="Tìm chức năng quản trị..."
      onGlobalSearch={handleGlobalSearch}
    >
      <AuthGuard>{children}</AuthGuard>
    </SaaSDashboardShell>
  );
}

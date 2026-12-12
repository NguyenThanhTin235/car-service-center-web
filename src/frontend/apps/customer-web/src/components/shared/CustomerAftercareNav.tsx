'use client';

import React from 'react';
import Link from 'next/link';

export type AftercareTabKey = 'invoices' | 'history' | 'warranty';

interface CustomerAftercareNavProps {
  active: AftercareTabKey;
  className?: string;
}

const AFTERCARE_LINKS: Array<{
  key: AftercareTabKey;
  href: string;
  label: string;
  icon: string;
}> = [
  {
    key: 'invoices',
    href: '/customer/invoices',
    label: 'Hóa đơn',
    icon: 'receipt_long',
  },
  {
    key: 'history',
    href: '/customer/history',
    label: 'Lịch sử sửa chữa',
    icon: 'history',
  },
  {
    key: 'warranty',
    href: '/customer/warranty',
    label: 'Bảo hành',
    icon: 'verified_user',
  },
];

export default function CustomerAftercareNav({
  active,
  className = '',
}: CustomerAftercareNavProps) {
  return (
    <nav
      aria-label="Điều hướng nhanh hậu mãi"
      data-testid="aftercare-quick-nav"
      className={`flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar ${className}`}
    >
      {AFTERCARE_LINKS.map((item) => {
        const isActive = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border transition-all ${
              isActive
                ? 'bg-primary text-on-primary border-primary shadow-xs'
                : 'bg-surface-container-lowest text-on-surface-variant border-surface-container-highest hover:bg-surface-container-low hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

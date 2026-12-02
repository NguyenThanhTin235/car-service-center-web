'use client';

import React from 'react';
import { usePermission } from '@/hooks/usePermission';

interface PermissionGateProps {
  permission?: string;
  anyOf?: string[];
  allOf?: string[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export default function PermissionGate({
  permission,
  anyOf,
  allOf,
  fallback = null,
  children,
}: PermissionGateProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions, isLoading } = usePermission();

  if (isLoading) return <>{fallback}</>;
  if (permission && !hasPermission(permission)) return <>{fallback}</>;
  if (anyOf && anyOf.length > 0 && !hasAnyPermission(anyOf)) return <>{fallback}</>;
  if (allOf && allOf.length > 0 && !hasAllPermissions(allOf)) return <>{fallback}</>;

  return <>{children}</>;
}

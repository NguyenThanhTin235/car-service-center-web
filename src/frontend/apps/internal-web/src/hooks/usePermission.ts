'use client';

import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { setPermissions } from '@/store/slices/authSlice';
import { rbacApi } from '@/lib/api/rbac.api';

let inFlightSync: Promise<void> | null = null;

export function usePermission() {
  const dispatch = useDispatch();
  const { isAuthenticated, user, permissions, permissionsLoaded } = useSelector(
    (state: RootState) => state.auth
  );

  useEffect(() => {
    if (!isAuthenticated || permissionsLoaded || inFlightSync) return;

    const controller = new AbortController();
    inFlightSync = rbacApi
      .getMyPermissions(controller.signal)
      .then((data) => {
        dispatch(setPermissions({ roles: data.roles, permissions: data.permissions }));
      })
      .catch(() => {
        // Ignore transient network errors; keep current permissions
      })
      .finally(() => {
        inFlightSync = null;
      });

    return () => {
      controller.abort();
    };
  }, [dispatch, isAuthenticated, permissionsLoaded]);

  const hasPermission = useCallback(
    (code: string) => {
      if (!isAuthenticated) return false;
      if (permissionsLoaded) return permissions.includes(code);
      return Array.isArray(user?.roles) && user.roles.some((r) => r.toUpperCase() === 'ADMIN');
    },
    [isAuthenticated, permissions, permissionsLoaded, user?.roles]
  );

  const hasAnyPermission = useCallback(
    (codes: string[]) => codes.some((c) => hasPermission(c)),
    [hasPermission]
  );

  const hasAllPermissions = useCallback(
    (codes: string[]) => codes.every((c) => hasPermission(c)),
    [hasPermission]
  );

  return {
    permissions,
    isLoading: isAuthenticated && !permissionsLoaded,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}

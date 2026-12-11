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

    inFlightSync = rbacApi
      .getMyPermissions()
      .then((data) => {
        if (Array.isArray(data?.permissions)) {
          dispatch(setPermissions({ roles: data.roles, permissions: data.permissions }));
        }
      })
      .catch(() => {
        // Ignore transient network errors; keep current permissions
      })
      .finally(() => {
        inFlightSync = null;
      });
  }, [dispatch, isAuthenticated, permissionsLoaded]);

  const userRoles = user?.roles;
  const hasPermission = useCallback(
    (code: string) => {
      if (!isAuthenticated) return false;
      if (permissionsLoaded && Array.isArray(permissions)) {
        return permissions.includes(code);
      }
      return Array.isArray(userRoles) && userRoles.some((r) => r.toUpperCase() === 'ADMIN');
    },
    [isAuthenticated, permissions, permissionsLoaded, userRoles]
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
    permissions: Array.isArray(permissions) ? permissions : [],
    isLoading: isAuthenticated && !permissionsLoaded,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}

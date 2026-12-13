'use client';

import { useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSessionWatcher } from '@car-service-center/ui';
import { RootState } from '@/store';
import { logout } from '@/store/slices/authSlice';
import api from '@/lib/axios';

export default function SessionWatcher() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();

  const checkSessionRequest = useCallback(() => api.get('/api/auth/me'), []);
  const handleLogout = useCallback(() => {
    dispatch(logout());
  }, [dispatch]);

  useSessionWatcher({
    isAuthenticated,
    userId: user?.id,
    checkSessionRequest,
    onLogout: handleLogout,
  });

  return null;
}

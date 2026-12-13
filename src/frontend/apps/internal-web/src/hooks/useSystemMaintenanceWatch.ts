'use client';

import { useInternalSystemStatus } from '@/components/admin/system-config/InternalSystemStatusProvider';

export function useSystemMaintenanceWatch() {
  return useInternalSystemStatus();
}

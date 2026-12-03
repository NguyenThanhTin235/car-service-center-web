'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export function useUnsavedChangesGuard<T>(currentValue: T, savedValue: T) {
  const router = useRouter();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const isDirty = useMemo(() => {
    try {
      return JSON.stringify(currentValue) !== JSON.stringify(savedValue);
    } catch {
      return false;
    }
  }, [currentValue, savedValue]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const requestNavigate = useCallback(
    (href: string) => {
      if (!isDirty) {
        router.push(href);
        return;
      }
      setPendingHref(href);
    },
    [isDirty, router]
  );

  const confirmLeave = useCallback(() => {
    const target = pendingHref;
    setPendingHref(null);
    if (target) {
      router.push(target);
    }
  }, [pendingHref, router]);

  const cancelLeave = useCallback(() => {
    setPendingHref(null);
  }, []);

  return {
    isDirty,
    pendingHref,
    requestNavigate,
    confirmLeave,
    cancelLeave,
  };
}

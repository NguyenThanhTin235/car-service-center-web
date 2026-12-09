'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { applyAppearanceThemeToDocument } from '@car-service-center/lib';
import {
  AppearanceConfig,
  DEFAULT_APPEARANCE_CONFIG,
  DEFAULT_MAINTENANCE_CONFIG,
  MaintenanceRuntimeState,
  WorkshopConfig,
  fetchPublicSystemStatus,
} from '@/lib/api/system-config.api';

export interface InitialInternalSystemStatus {
  serverNow?: string;
  workshop?: Partial<WorkshopConfig>;
  appearance?: Partial<AppearanceConfig>;
  maintenance?: MaintenanceRuntimeState;
}

const FALLBACK_RUNTIME: MaintenanceRuntimeState = {
  status: 'ONLINE',
  isEffectiveMaintenance: false,
  isInWarningWindow: false,
  remainingSecondsToStart: null,
  remainingSecondsToEnd: null,
  serverNow: new Date().toISOString(),
  config: DEFAULT_MAINTENANCE_CONFIG,
};

interface InternalSystemStatusContextValue {
  runtime: MaintenanceRuntimeState;
  brandLogoUrl: string | null;
  brandName: string;
  liveSecondsToStart: number | null;
  liveSecondsToEnd: number | null;
  refresh: () => Promise<void>;
}

const InternalSystemStatusContext = createContext<InternalSystemStatusContextValue>({
  runtime: FALLBACK_RUNTIME,
  brandLogoUrl: null,
  brandName: 'AutoCare Pro',
  liveSecondsToStart: null,
  liveSecondsToEnd: null,
  refresh: async () => {},
});

export function useInternalSystemStatus() {
  return useContext(InternalSystemStatusContext);
}

export default function InternalSystemStatusProvider({
  children,
  initialStatus,
}: {
  children: React.ReactNode;
  initialStatus?: InitialInternalSystemStatus | null;
}) {
  const [runtime, setRuntime] = useState<MaintenanceRuntimeState>(() =>
    initialStatus?.maintenance?.status ? initialStatus.maintenance : FALLBACK_RUNTIME
  );
  const [appearance, setAppearance] = useState<AppearanceConfig>(() =>
    initialStatus?.appearance
      ? {
          ...DEFAULT_APPEARANCE_CONFIG,
          ...initialStatus.appearance,
          colors: { ...DEFAULT_APPEARANCE_CONFIG.colors, ...(initialStatus.appearance.colors || {}) },
          typography: {
            ...DEFAULT_APPEARANCE_CONFIG.typography,
            ...(initialStatus.appearance.typography || {}),
          },
          content: { ...DEFAULT_APPEARANCE_CONFIG.content, ...(initialStatus.appearance.content || {}) },
        }
      : DEFAULT_APPEARANCE_CONFIG
  );
  const [brandLogoUrl, setBrandLogoUrl] = useState<string | null>(
    () => initialStatus?.appearance?.logoUrl || initialStatus?.workshop?.logoUrl || null
  );
  const [brandName, setBrandName] = useState<string>(
    () => initialStatus?.appearance?.brandDisplayName || 'AutoCare Pro'
  );
  const [clockOffsetMs, setClockOffsetMs] = useState(() => {
    const serverMs = Date.parse(initialStatus?.maintenance?.serverNow || initialStatus?.serverNow || '');
    return Number.isFinite(serverMs) ? serverMs - Date.now() : 0;
  });
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());
  const mountedRef = useRef(true);

  const applyRuntime = useCallback((next?: MaintenanceRuntimeState | null) => {
    if (!next || typeof next.status !== 'string' || !next.config) return;
    setRuntime(next);
    if (next.serverNow) {
      const serverMs = Date.parse(next.serverNow);
      if (Number.isFinite(serverMs)) {
        setClockOffsetMs(serverMs - Date.now());
      }
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await fetchPublicSystemStatus();
      if (!mountedRef.current || !data) return;
      if (data.maintenance) {
        applyRuntime(data.maintenance);
      }
      if (data.appearance) {
        setAppearance({
          ...DEFAULT_APPEARANCE_CONFIG,
          ...data.appearance,
          colors: { ...DEFAULT_APPEARANCE_CONFIG.colors, ...(data.appearance.colors || {}) },
          typography: {
            ...DEFAULT_APPEARANCE_CONFIG.typography,
            ...(data.appearance.typography || {}),
          },
          content: { ...DEFAULT_APPEARANCE_CONFIG.content, ...(data.appearance.content || {}) },
        });
      }
      const nextLogo = data.appearance?.logoUrl || data.workshop?.logoUrl || null;
      setBrandLogoUrl(nextLogo);
      if (data.appearance?.brandDisplayName) {
        setBrandName(data.appearance.brandDisplayName);
      }
    } catch {
      // Keep current/fallback state silently
    }
  }, [applyRuntime]);

  useEffect(() => {
    mountedRef.current = true;
    void Promise.resolve().then(() => refresh());

    const handleCustomUpdate = (e: Event) => {
      const custom = e as CustomEvent<MaintenanceRuntimeState>;
      if (custom.detail?.status) {
        applyRuntime(custom.detail);
      } else {
        void refresh();
      }
    };

    const handleConfigUpdate = () => {
      void refresh();
    };

    window.addEventListener('autocare:maintenance-updated', handleCustomUpdate);
    window.addEventListener('autocare:config-updated', handleConfigUpdate);
    const pollId = window.setInterval(() => {
      void refresh();
    }, 30_000);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('autocare:maintenance-updated', handleCustomUpdate);
      window.removeEventListener('autocare:config-updated', handleConfigUpdate);
      window.clearInterval(pollId);
    };
  }, [applyRuntime, refresh]);

  useEffect(() => {
    applyAppearanceThemeToDocument(appearance, (colors, root) => {
      if (colors.accent) root.style.setProperty('--color-surface-tint', colors.accent);
      if (colors.background) root.style.setProperty('--color-surface', colors.background);
      if (colors.text) {
        root.style.setProperty('--color-on-background', colors.text);
        root.style.setProperty('--color-on-surface', colors.text);
      }
    });
  }, [appearance]);

  useEffect(() => {
    if (runtime.status === 'ONLINE') return;
    const timer = window.setInterval(() => {
      setTickNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [runtime.status]);

  const effectiveNowMs = tickNowMs + clockOffsetMs;
  const startMs = runtime.config.scheduledStartAt ? Date.parse(runtime.config.scheduledStartAt) : Number.NaN;
  const endMs = runtime.config.estimatedEndAt ? Date.parse(runtime.config.estimatedEndAt) : Number.NaN;

  const liveSecondsToStart = Number.isFinite(startMs)
    ? Math.max(0, Math.ceil((startMs - effectiveNowMs) / 1000))
    : runtime.remainingSecondsToStart;

  const liveSecondsToEnd = Number.isFinite(endMs)
    ? Math.max(0, Math.ceil((endMs - effectiveNowMs) / 1000))
    : runtime.remainingSecondsToEnd;

  return (
    <InternalSystemStatusContext.Provider
      value={{
        runtime,
        brandLogoUrl,
        brandName,
        liveSecondsToStart,
        liveSecondsToEnd,
        refresh,
      }}
    >
      {children}
    </InternalSystemStatusContext.Provider>
  );
}

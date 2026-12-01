'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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

export const InternalSystemStatusContext = createContext<InternalSystemStatusContextValue>({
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
    void refresh();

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
    const root = document.documentElement;
    const { colors, typography, faviconUrl } = appearance;
    if (colors.primary) {
      root.style.setProperty('--theme-primary', colors.primary);
      root.style.setProperty(
        '--theme-primary-hover',
        `color-mix(in srgb, ${colors.primary} 86%, #000000)`
      );
      root.style.setProperty(
        '--theme-primary-active',
        `color-mix(in srgb, ${colors.primary} 74%, #000000)`
      );
      root.style.setProperty('--color-primary', colors.primary);
    }
    if (colors.accent) {
      root.style.setProperty('--theme-accent', colors.accent);
      root.style.setProperty('--color-surface-tint', colors.accent);
    }
    if (colors.secondary) {
      root.style.setProperty('--theme-secondary', colors.secondary);
      root.style.setProperty('--color-secondary', colors.secondary);
    }
    if (colors.background) {
      root.style.setProperty('--theme-bg', colors.background);
      root.style.setProperty('--color-background', colors.background);
      root.style.setProperty('--color-surface', colors.background);
    }
    if (colors.text) {
      root.style.setProperty('--theme-text', colors.text);
      root.style.setProperty('--color-on-background', colors.text);
      root.style.setProperty('--color-on-surface', colors.text);
    }
    if (colors.border) {
      root.style.setProperty('--theme-border', colors.border);
      root.style.setProperty('--color-outline-variant', colors.border);
    }

    const primaryFont = typography.primaryFont || 'Be Vietnam Pro';
    const secondaryFont = typography.secondaryFont || 'JetBrains Mono';
    const baseSize = typography.baseFontSizePx || 15;

    root.style.setProperty('--theme-font-sans', `"${primaryFont}", "Be Vietnam Pro", sans-serif`);
    root.style.setProperty(
      '--theme-font-mono',
      secondaryFont === 'None'
        ? `"${primaryFont}", "Be Vietnam Pro", sans-serif`
        : `"${secondaryFont}", "JetBrains Mono", monospace`
    );
    root.style.setProperty('--theme-base-size', `${baseSize}px`);

    const googleFontFamilies: string[] = [];
    if (primaryFont !== 'Be Vietnam Pro') {
      googleFontFamilies.push(`family=${encodeURIComponent(primaryFont)}:wght@400;500;600;700`);
    }
    if (secondaryFont !== 'JetBrains Mono' && secondaryFont !== 'None') {
      googleFontFamilies.push(`family=${encodeURIComponent(secondaryFont)}:wght@500;600;700`);
    }
    if (googleFontFamilies.length > 0) {
      let fontLink = document.getElementById('autocare-dynamic-fonts') as HTMLLinkElement | null;
      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = 'autocare-dynamic-fonts';
        fontLink.rel = 'stylesheet';
        document.head.appendChild(fontLink);
      }
      fontLink.href = `https://fonts.googleapis.com/css2?${googleFontFamilies.join('&')}&display=swap`;
    }

    if (faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = faviconUrl;
    }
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

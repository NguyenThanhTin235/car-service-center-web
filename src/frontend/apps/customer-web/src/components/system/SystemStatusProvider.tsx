'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '@/lib/axios';
import PreMaintenanceBanner from './PreMaintenanceBanner';
import CustomerMaintenanceScreen from './CustomerMaintenanceScreen';

export interface PublicWorkshopInfo {
  logoUrl: string | null;
  workshopName: string;
  streetAddress: string;
  ward: string;
  district: string;
  province: string;
  googleMapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  hotline: string;
  contactEmail: string;
  allowedWeekdays: number[];
  openTime: string;
  closeTime: string;
  hasBreakTime: boolean;
  breakStart: string;
  breakEnd: string;
}

export interface PublicAppearanceInfo {
  logoUrl: string | null;
  faviconUrl: string | null;
  siteName: string;
  brandDisplayName: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    border: string;
  };
  typography: {
    primaryFont: string;
    secondaryFont: string;
    baseFontSizePx: number;
  };
  content: {
    metaTitle: string;
    metaDescription: string;
    homepageAnnouncement: string;
    showAnnouncement: boolean;
  };
}

export interface PublicMaintenanceRuntime {
  status: 'ONLINE' | 'SCHEDULED' | 'PRE_MAINTENANCE_WARNING' | 'MAINTENANCE';
  isEffectiveMaintenance: boolean;
  isInWarningWindow: boolean;
  remainingSecondsToStart: number | null;
  remainingSecondsToEnd: number | null;
  serverNow: string;
  config: {
    scheduledStartAt: string | null;
    estimatedEndAt: string | null;
    notifyBeforeMinutes: number;
    title: string;
    message: string;
    bannerUrl: string | null;
    useWorkshopLogo: boolean;
    supportHotline: string;
    supportEmail: string;
  };
}

const DEFAULT_WORKSHOP: PublicWorkshopInfo = {
  logoUrl: null,
  workshopName: 'AutoCare Pro',
  streetAddress: 'Khu Công Nghệ Cao',
  ward: '',
  district: 'TP. Thủ Đức',
  province: 'TP. Hồ Chí Minh',
  googleMapsUrl: '',
  latitude: 10.841128,
  longitude: 106.809883,
  hotline: '1900 6868',
  contactEmail: 'cskh@autocarepro.vn',
  allowedWeekdays: [1, 2, 3, 4, 5, 6],
  openTime: '08:00',
  closeTime: '18:00',
  hasBreakTime: false,
  breakStart: '12:00',
  breakEnd: '13:30',
};

const DEFAULT_APPEARANCE: PublicAppearanceInfo = {
  logoUrl: null,
  faviconUrl: null,
  siteName: 'AutoCare Pro',
  brandDisplayName: 'AutoCare Pro',
  colors: {
    primary: '#0050CD',
    secondary: '#059669',
    accent: '#0866FF',
    background: '#F6F8FC',
    text: '#0F172A',
    border: '#E2E8F0',
  },
  typography: {
    primaryFont: 'Be Vietnam Pro',
    secondaryFont: 'JetBrains Mono',
    baseFontSizePx: 15,
  },
  content: {
    metaTitle: 'AutoCare Pro – Cổng Dịch vụ Kỹ thuật Ô tô',
    metaDescription: '',
    homepageAnnouncement: '',
    showAnnouncement: false,
  },
};

const DEFAULT_MAINTENANCE: PublicMaintenanceRuntime = {
  status: 'ONLINE',
  isEffectiveMaintenance: false,
  isInWarningWindow: false,
  remainingSecondsToStart: null,
  remainingSecondsToEnd: null,
  serverNow: new Date().toISOString(),
  config: {
    scheduledStartAt: null,
    estimatedEndAt: null,
    notifyBeforeMinutes: 30,
    title: 'Hệ thống đang bảo trì & nâng cấp định kỳ',
    message:
      'Chúng tôi đang nâng cấp hệ thống để phục vụ Quý khách tốt hơn. Mọi dữ liệu lịch hẹn và lệnh sửa chữa tại xưởng vẫn được bảo toàn nguyên vẹn.',
    bannerUrl: null,
    useWorkshopLogo: true,
    supportHotline: '1900 6868',
    supportEmail: 'cskh@autocarepro.vn',
  },
};

export interface InitialPublicSystemStatus {
  serverNow?: string;
  workshop?: Partial<PublicWorkshopInfo>;
  appearance?: Partial<PublicAppearanceInfo>;
  maintenance?: Partial<PublicMaintenanceRuntime>;
}

interface SystemStatusContextValue {
  workshop: PublicWorkshopInfo;
  appearance: PublicAppearanceInfo;
  maintenance: PublicMaintenanceRuntime;
  refreshStatus: () => Promise<void>;
}

const SystemStatusContext = createContext<SystemStatusContextValue>({
  workshop: DEFAULT_WORKSHOP,
  appearance: DEFAULT_APPEARANCE,
  maintenance: DEFAULT_MAINTENANCE,
  refreshStatus: async () => {},
});

export function usePublicSystemStatus() {
  return useContext(SystemStatusContext);
}

export default function SystemStatusProvider({
  children,
  initialStatus,
}: {
  children: React.ReactNode;
  initialStatus?: InitialPublicSystemStatus | null;
}) {
  const [workshop, setWorkshop] = useState<PublicWorkshopInfo>(() =>
    initialStatus?.workshop ? { ...DEFAULT_WORKSHOP, ...initialStatus.workshop } : DEFAULT_WORKSHOP
  );
  const [appearance, setAppearance] = useState<PublicAppearanceInfo>(() =>
    initialStatus?.appearance
      ? {
          ...DEFAULT_APPEARANCE,
          ...initialStatus.appearance,
          colors: { ...DEFAULT_APPEARANCE.colors, ...(initialStatus.appearance.colors || {}) },
          typography: {
            ...DEFAULT_APPEARANCE.typography,
            ...(initialStatus.appearance.typography || {}),
          },
          content: { ...DEFAULT_APPEARANCE.content, ...(initialStatus.appearance.content || {}) },
        }
      : DEFAULT_APPEARANCE
  );
  const [maintenance, setMaintenance] = useState<PublicMaintenanceRuntime>(() =>
    initialStatus?.maintenance
      ? {
          ...DEFAULT_MAINTENANCE,
          ...initialStatus.maintenance,
          config: {
            ...DEFAULT_MAINTENANCE.config,
            ...(initialStatus.maintenance.config || {}),
          },
        }
      : DEFAULT_MAINTENANCE
  );
  const [clockOffsetMs, setClockOffsetMs] = useState(() => {
    const serverMs = Date.parse(initialStatus?.maintenance?.serverNow || initialStatus?.serverNow || '');
    return Number.isFinite(serverMs) ? serverMs - Date.now() : 0;
  });
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());
  const mountedRef = useRef(true);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.get('/api/public/system-status');
      const payload = res.data?.data;
      if (!mountedRef.current || !payload || Array.isArray(payload)) return;

      if (payload.workshop && typeof payload.workshop.workshopName === 'string') {
        setWorkshop(payload.workshop);
      }
      if (payload.appearance && typeof payload.appearance.brandDisplayName === 'string') {
        setAppearance(payload.appearance);
        if (payload.appearance.content?.metaTitle) {
          document.title = payload.appearance.content.metaTitle;
        }
      }
      if (payload.maintenance && typeof payload.maintenance.status === 'string') {
        setMaintenance(payload.maintenance);
        const serverMs = Date.parse(payload.maintenance.serverNow || payload.serverNow);
        if (Number.isFinite(serverMs)) {
          setClockOffsetMs(serverMs - Date.now());
        }
      }
    } catch {
      // Keep safe defaults if endpoint is unavailable or mocked
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchStatus();

    const handleMaintenanceEvent = (e: Event) => {
      const detail = (e as CustomEvent<PublicMaintenanceRuntime>).detail;
      if (detail && typeof detail.status === 'string') {
        setMaintenance(detail);
        const serverMs = Date.parse(detail.serverNow);
        if (Number.isFinite(serverMs)) {
          setClockOffsetMs(serverMs - Date.now());
        }
      } else {
        void fetchStatus();
      }
    };

    const handleConfigEvent = () => {
      void fetchStatus();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchStatus();
      }
    };

    window.addEventListener('autocare:maintenance-updated', handleMaintenanceEvent);
    window.addEventListener('autocare:config-updated', handleConfigEvent);
    document.addEventListener('visibilitychange', handleVisibility);

    const pollId = window.setInterval(() => {
      void fetchStatus();
    }, 30_000);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('autocare:maintenance-updated', handleMaintenanceEvent);
      window.removeEventListener('autocare:config-updated', handleConfigEvent);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(pollId);
    };
  }, [fetchStatus]);

  useEffect(() => {
    const root = document.documentElement;
    if (appearance.colors.primary) {
      root.style.setProperty('--theme-primary', appearance.colors.primary);
      root.style.setProperty(
        '--theme-primary-hover',
        `color-mix(in srgb, ${appearance.colors.primary} 86%, #000000)`
      );
      root.style.setProperty(
        '--theme-primary-active',
        `color-mix(in srgb, ${appearance.colors.primary} 74%, #000000)`
      );
      root.style.setProperty('--color-primary', appearance.colors.primary);
      root.style.setProperty('--color-accent', appearance.colors.primary);
    }
    if (appearance.colors.accent) {
      root.style.setProperty('--theme-accent', appearance.colors.accent);
      root.style.setProperty('--color-accent-hover', appearance.colors.accent);
    }
    if (appearance.colors.secondary) {
      root.style.setProperty('--theme-secondary', appearance.colors.secondary);
      root.style.setProperty('--color-secondary', appearance.colors.secondary);
    }
    if (appearance.colors.background) {
      root.style.setProperty('--theme-bg', appearance.colors.background);
      root.style.setProperty('--color-canvas', appearance.colors.background);
      root.style.setProperty('--color-background', appearance.colors.background);
    }
    if (appearance.colors.text) {
      root.style.setProperty('--theme-text', appearance.colors.text);
      root.style.setProperty('--color-ink-primary', appearance.colors.text);
    }
    if (appearance.colors.border) {
      root.style.setProperty('--theme-border', appearance.colors.border);
      root.style.setProperty('--color-hairline', appearance.colors.border);
      root.style.setProperty('--color-outline-variant', appearance.colors.border);
    }

    const primaryFont = appearance.typography.primaryFont || 'Be Vietnam Pro';
    const secondaryFont = appearance.typography.secondaryFont || 'JetBrains Mono';
    const baseSize = appearance.typography.baseFontSizePx || 15;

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

    if (appearance.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = appearance.faviconUrl;
    }
  }, [appearance]);

  useEffect(() => {
    if (maintenance.status === 'ONLINE') return;
    const timer = window.setInterval(() => {
      setTickNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [maintenance.status]);

  const effectiveNowMs = tickNowMs + clockOffsetMs;
  const startMs = maintenance.config.scheduledStartAt
    ? Date.parse(maintenance.config.scheduledStartAt)
    : Number.NaN;
  const endMs = maintenance.config.estimatedEndAt
    ? Date.parse(maintenance.config.estimatedEndAt)
    : Number.NaN;

  const liveSecondsToStart = Number.isFinite(startMs)
    ? Math.max(0, Math.ceil((startMs - effectiveNowMs) / 1000))
    : maintenance.remainingSecondsToStart;
  const liveSecondsToEnd = Number.isFinite(endMs)
    ? Math.max(0, Math.ceil((endMs - effectiveNowMs) / 1000))
    : maintenance.remainingSecondsToEnd;

  return (
    <SystemStatusContext.Provider
      value={{ workshop, appearance, maintenance, refreshStatus: fetchStatus }}
    >
      {maintenance.status === 'MAINTENANCE' || maintenance.isEffectiveMaintenance ? (
        <CustomerMaintenanceScreen
          title={maintenance.config.title}
          message={maintenance.config.message}
          estimatedEndAt={maintenance.config.estimatedEndAt}
          remainingSecondsToEnd={liveSecondsToEnd}
          logoUrl={appearance.logoUrl || workshop.logoUrl}
          bannerUrl={maintenance.config.bannerUrl}
          useWorkshopLogo={maintenance.config.useWorkshopLogo}
          supportHotline={maintenance.config.supportHotline || workshop.hotline}
          supportEmail={maintenance.config.supportEmail || workshop.contactEmail}
          brandName={appearance.brandDisplayName || workshop.workshopName}
        />
      ) : (
        <>
          {maintenance.status === 'PRE_MAINTENANCE_WARNING' && (
            <PreMaintenanceBanner
              remainingSeconds={liveSecondsToStart}
              scheduledStartAt={maintenance.config.scheduledStartAt}
              estimatedEndAt={maintenance.config.estimatedEndAt}
            />
          )}
          {appearance.content.showAnnouncement &&
            appearance.content.homepageAnnouncement.trim() && (
              <div
                data-testid="customer-homepage-announcement"
                style={{ backgroundColor: appearance.colors.accent || '#0866FF' }}
                className="w-full text-white text-xs font-semibold text-center px-4 py-2 no-print"
              >
                {appearance.content.homepageAnnouncement}
              </div>
            )}
          {children}
        </>
      )}
    </SystemStatusContext.Provider>
  );
}

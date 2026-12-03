import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["vietnamese", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AutoCare Pro - Trang Quản Trị",
  description: "Hệ thống quản trị và vận hành dịch vụ ô tô AutoCare Pro",
};

import StoreProvider from "@/components/StoreProvider";
import InternalSystemStatusProvider, {
  InitialInternalSystemStatus,
} from "@/components/admin/system-config/InternalSystemStatusProvider";
import { WebVitalsReporter } from "@car-service-center/ui";
import { Toaster } from "react-hot-toast";

export const dynamic = "force-dynamic";

async function getInitialInternalSystemStatus(): Promise<InitialInternalSystemStatus | null> {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "");
  try {
    const res = await fetch(`${baseUrl}/api/public/system-status`, {
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialStatus = await getInitialInternalSystemStatus();
  const app = initialStatus?.appearance;
  const primary = app?.colors?.primary;
  const ssrThemeStyle = app
    ? ({
        '--theme-primary': primary,
        '--theme-primary-hover': primary ? `color-mix(in srgb, ${primary} 86%, #000000)` : undefined,
        '--theme-primary-active': primary ? `color-mix(in srgb, ${primary} 74%, #000000)` : undefined,
        '--theme-secondary': app.colors?.secondary,
        '--theme-accent': app.colors?.accent,
        '--theme-bg': app.colors?.background,
        '--theme-text': app.colors?.text,
        '--theme-border': app.colors?.border,
        '--theme-font-sans': app.typography?.primaryFont
          ? `"${app.typography.primaryFont}", "Be Vietnam Pro", sans-serif`
          : undefined,
        '--theme-font-mono':
          app.typography?.secondaryFont === 'None'
            ? `"${app.typography?.primaryFont || 'Be Vietnam Pro'}", sans-serif`
            : app.typography?.secondaryFont
              ? `"${app.typography.secondaryFont}", "JetBrains Mono", monospace`
              : undefined,
        '--theme-base-size': app.typography?.baseFontSizePx
          ? `${app.typography.baseFontSizePx}px`
          : undefined,
      } as React.CSSProperties)
    : undefined;

  return (
    <html
      lang="vi"
      style={ssrThemeStyle}
      className={`${beVietnamPro.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className={`${beVietnamPro.className} min-h-full flex flex-col`}>
        <StoreProvider>
          <WebVitalsReporter appName="internal-web" />
          <InternalSystemStatusProvider initialStatus={initialStatus}>
            {children}
          </InternalSystemStatusProvider>
        </StoreProvider>
        <Toaster 
          position="bottom-right" 
          toastOptions={{
            className: 'border border-outline-variant shadow-lg font-semibold text-body-md bg-surface-container-lowest text-on-surface rounded-xl',
            duration: 3000,
            style: {
              padding: '16px',
            },
            success: {
              iconTheme: {
                primary: '#16a34a',
                secondary: '#ffffff',
              },
            },
            error: {
              iconTheme: {
                primary: '#dc2626',
                secondary: '#ffffff',
              },
            }
          }}
        />
      </body>
    </html>
  );
}

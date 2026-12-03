import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import StoreProvider from "@/components/StoreProvider";
import SystemStatusProvider, {
  InitialPublicSystemStatus,
} from "@/components/system/SystemStatusProvider";
import { WebVitalsReporter } from "@car-service-center/ui";

export const dynamic = "force-dynamic";

async function getInitialSystemStatus(): Promise<InitialPublicSystemStatus | null> {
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
  title: "AutoCare Pro – Cổng Dịch vụ Kỹ thuật Ô tô",
  description:
    "Đặt lịch bảo dưỡng, theo dõi tiến độ sửa chữa trực tiếp, duyệt báo giá minh bạch và thanh toán SePay tại AutoCare Pro.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialStatus = await getInitialSystemStatus();
  const app = initialStatus?.appearance;
  const ssrThemeStyle = app
    ? ({
        '--theme-primary': app.colors?.primary,
        '--theme-primary-hover': app.colors?.primary
          ? `color-mix(in srgb, ${app.colors.primary} 86%, #000000)`
          : undefined,
        '--theme-primary-active': app.colors?.primary
          ? `color-mix(in srgb, ${app.colors.primary} 74%, #000000)`
          : undefined,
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
      <body className="min-h-full flex flex-col bg-canvas text-ink-primary font-sans selection:bg-accent-soft selection:text-accent-ink">
        <StoreProvider>
          <WebVitalsReporter appName="customer-web" />
          <SystemStatusProvider initialStatus={initialStatus}>{children}</SystemStatusProvider>
        </StoreProvider>
      </body>
    </html>
  );
}

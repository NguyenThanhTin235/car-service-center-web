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
import { buildSsrThemeStyle, fetchInitialSystemStatus } from "@car-service-center/lib";
import { Toaster } from "react-hot-toast";

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialStatus = await fetchInitialSystemStatus<InitialInternalSystemStatus>();
  const ssrThemeStyle = buildSsrThemeStyle(initialStatus?.appearance) as React.CSSProperties | undefined;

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

import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import "@/styles/theme.css";
import { QueueProvider } from "@/components/QueueContext";
import { AuthGate } from "@/components/AuthGate";
import { PwaSupport } from "@/components/PwaSupport";
export const metadata: Metadata = {
  title: "CareQueue | Heal Campus",
  description: "Your care, without the wait.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#146b57" };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script
          id="carequeue-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(()=>{try{const state=JSON.parse(localStorage.getItem("heal-campus-queue-v1")||"{}");const theme=state.dark?"dark":"light";document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme}catch{document.documentElement.dataset.theme="light"}})();`,
          }}
        />
        <QueueProvider>
          <AuthGate><PwaSupport />{children}</AuthGate>
        </QueueProvider>
      </body>
    </html>
  );
}

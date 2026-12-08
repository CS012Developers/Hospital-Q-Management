import type { Metadata } from "next";
import "./globals.css";
import { QueueProvider } from "@/components/QueueContext";
import { AuthGate } from "@/components/AuthGate";
export const metadata: Metadata = {
  title: "CareQueue | Heal Campus",
  description: "Your care, without the wait.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <QueueProvider><AuthGate>{children}</AuthGate></QueueProvider>
      </body>
    </html>
  );
}

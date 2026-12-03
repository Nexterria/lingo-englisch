import type { Metadata, Viewport } from "next";

import { ExitModal } from "@/components/modals/exit-modal";
import { HeartsModal } from "@/components/modals/hearts-modal";
import { PracticeModal } from "@/components/modals/practice-modal";
import { Toaster } from "@/components/ui/sonner";
import { siteConfig } from "@/config";
import { locale } from "@/lib/i18n";

import "vazirmatn/Vazirmatn-Variable-font-face.css";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#6750A4",
};

export const metadata: Metadata = siteConfig;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={locale.lang} dir={locale.dir}>
      <body className="font-fa">
        <Toaster theme="light" richColors closeButton position="top-center" />
        <ExitModal />
        <HeartsModal />
        <PracticeModal />
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import Script from "next/script";

import { ExitModal } from "@/components/modals/exit-modal";
import { HeartsModal } from "@/components/modals/hearts-modal";
import { PracticeModal } from "@/components/modals/practice-modal";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { Toaster } from "@/components/ui/sonner";
import { siteConfig } from "@/config";
import { locale } from "@/lib/i18n";

import "vazirmatn/Vazirmatn-Variable-font-face.css";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#4F46E5",
};

export const metadata: Metadata = siteConfig;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={locale.lang} dir={locale.dir} suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {`try {
            const saved = localStorage.getItem("lingo-theme");
            const dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
            document.documentElement.classList.toggle("dark", dark);
            document.documentElement.style.colorScheme = dark ? "dark" : "light";
          } catch (_) {}`}
        </Script>
      </head>
      <body className="font-fa">
        <Toaster richColors closeButton position="top-center" />
        <ExitModal />
        <HeartsModal />
        <PracticeModal />
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4DC507" },
    { media: "(prefers-color-scheme: dark)", color: "#245E0A" },
  ],
};

export const metadata: Metadata = siteConfig;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const theme = cookieStore.get("lingo-theme")?.value;
  const isDark = theme === "dark";

  return (
    <html
      lang={locale.lang}
      dir={locale.dir}
      className={isDark ? "dark" : undefined}
      suppressHydrationWarning
    >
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

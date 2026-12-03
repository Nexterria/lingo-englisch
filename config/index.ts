import type { Metadata } from "next";

import { t } from "@/lib/i18n";

export const siteConfig: Metadata = {
  title: t.appName,
  description: t.appDescription,
} as const;

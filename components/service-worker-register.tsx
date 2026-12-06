"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { t } from "@/lib/i18n";

export const ServiceWorkerRegister = () => {
  useEffect(() => {
    if (!window.isSecureContext || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch(() => {
      toast.error(t.errors.generic);
    });
  }, []);

  return null;
};

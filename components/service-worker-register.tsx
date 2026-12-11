"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { t } from "@/lib/i18n";

export const ServiceWorkerRegister = () => {
  useEffect(() => {
    if (!window.isSecureContext || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => {
          void registration.unregister();
        });
      });
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      toast.error(t.errors.generic);
    });
  }, []);

  return null;
};

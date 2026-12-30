"use client";

import { useSkipListening, setSkipListening } from "@/lib/listening-preference";
import { t } from "@/lib/i18n";
import { toast } from "sonner";

export const ListeningPreference = () => {
  const skip = useSkipListening();

  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-4">
      <input
        type="checkbox"
        checked={skip}
        onChange={(event) => {
          if (!setSkipListening(event.target.checked))
            toast.error(t.errors.generic);
        }}
        className="mt-1 h-5 w-5 accent-brand-600"
      />
      <span>
        <span className="block font-bold">{t.settings.skipListening}</span>
        <span className="text-sm text-muted-foreground">
          {t.settings.skipListeningDescription}
        </span>
      </span>
    </label>
  );
};

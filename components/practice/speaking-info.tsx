"use client";

import { p } from "@/lib/i18n/practice";

import { useSpeechSupport } from "./speak-task";

/** What this browser can do, before the learner starts. */
export const SpeakingInfo = () => {
  const support = useSpeechSupport();
  if (!support) return null;
  return (
    <p className="mt-6 max-w-prose text-sm text-muted-foreground">
      {support === "recognise"
        ? `${p.speaking.honest} ${p.speaking.cloud}`
        : support === "insecure"
          ? p.speaking.insecure
          : p.speaking.unsupported}
    </p>
  );
};

"use client";

import { useSyncExternalStore } from "react";

import { p } from "@/lib/i18n/practice";
import { englishVoices } from "@/lib/speech";

import { ListenButtons } from "./session";

const onVoices = (update: () => void) => {
  if (!("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", update);
  return () =>
    window.speechSynthesis.removeEventListener("voiceschanged", update);
};

export const DialogLines = ({ lines }: { lines: [string, string][] }) => (
  <ol dir="ltr" lang="en" className="space-y-2 text-lg">
    {lines.map(([who, line], i) => (
      <li key={i} className="flex gap-3">
        <span className="w-5 shrink-0 font-bold text-muted-foreground">{who}</span>
        {line}
      </li>
    ))}
  </ol>
);

/** Reads the dialogue; without an English voice the text is shown instead. */
export const DialogPlayer = ({ lines }: { lines: [string, string][] }) => {
  const voice = useSyncExternalStore(
    onVoices,
    () => englishVoices().length > 0,
    () => true
  );
  return (
    <div className="space-y-4">
      <ListenButtons text={lines.map(([, line]) => line).join(" ")} />
      {!voice && (
        <>
          <p>{p.listening.noVoice}</p>
          <DialogLines lines={lines} />
        </>
      )}
    </div>
  );
};

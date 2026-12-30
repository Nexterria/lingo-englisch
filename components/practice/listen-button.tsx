"use client";

import { Volume2 } from "lucide-react";

import { p } from "@/lib/i18n/practice";
import { pronounce } from "@/lib/speech";

/** An English word or phrase that can be tapped to hear it. */
export const ListenButton = ({ text, label }: { text: string; label: string }) => (
  <button
    type="button"
    lang="en"
    onClick={() => pronounce(text)}
    title={p.practice.listen}
    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-muted px-3 text-start font-bold hover:bg-accent"
  >
    <Volume2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
    {label}
  </button>
);

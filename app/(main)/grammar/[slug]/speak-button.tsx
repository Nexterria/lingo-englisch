"use client";

import { Volume2 } from "lucide-react";

import { pronounce } from "@/lib/speech";

type SpeakButtonProps = {
  text: string;
};

export const SpeakButton = ({ text }: SpeakButtonProps) => (
  <button
    type="button"
    onClick={() => pronounce(text)}
    className="inline-flex h-8 w-8 items-center justify-center rounded-full border text-slate-600 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-accent"
    aria-label={text}
    title={text}
  >
    <Volume2 className="h-4 w-4" />
  </button>
);

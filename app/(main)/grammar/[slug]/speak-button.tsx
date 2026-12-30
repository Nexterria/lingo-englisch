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
    className="inline-flex h-8 w-8 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
    aria-label={text}
    title={text}
  >
    <Volume2 className="h-4 w-4" />
  </button>
);

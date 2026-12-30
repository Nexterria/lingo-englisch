"use client";

import { Volume2 } from "lucide-react";

import { pronounce } from "@/lib/speech";

type PlayButtonProps = { word: string; audioUrl: string | null; label: string };

export const PlayButton = ({ word, audioUrl, label }: PlayButtonProps) => (
  <button
    type="button"
    aria-label={`${label}: ${word}`}
    onClick={() => pronounce(word, audioUrl)}
    className="flex h-11 w-11 items-center justify-center rounded-full text-brand-500 transition hover:bg-brand-50"
  >
    <Volume2 className="h-5 w-5" />
  </button>
);

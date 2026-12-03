"use client";

import { Volume2 } from "lucide-react";

import { playAudio, speakEnglish } from "@/lib/speech";

type PlayButtonProps = { word: string; audioUrl: string | null; label: string };

export const PlayButton = ({ word, audioUrl, label }: PlayButtonProps) => (
  <button
    type="button"
    aria-label={`${label}: ${word}`}
    onClick={() =>
      audioUrl
        ? playAudio(audioUrl, () => speakEnglish(word))
        : speakEnglish(word)
    }
    className="rounded-full p-2 text-brand-500 transition hover:bg-brand-50"
  >
    <Volume2 className="h-5 w-5" />
  </button>
);

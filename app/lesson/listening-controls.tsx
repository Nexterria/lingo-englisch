"use client";

import { useCallback, useEffect } from "react";

import { Volume2 } from "lucide-react";

import { t } from "@/lib/i18n";
import { playAudio, speakEnglish } from "@/lib/speech";

type ListeningControlsProps = {
  text: string;
  audioSrc: string | null;
};

export const ListeningControls = ({
  text,
  audioSrc,
}: ListeningControlsProps) => {
  const play = useCallback(
    () =>
      audioSrc
        ? playAudio(audioSrc, () => speakEnglish(text))
        : speakEnglish(text),
    [audioSrc, text]
  );

  useEffect(() => {
    play();
  }, [play]);

  return (
    <div className="mb-5 flex justify-center gap-3">
      <button
        type="button"
        onClick={play}
        className="inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 font-semibold hover:bg-slate-50 dark:hover:bg-accent"
      >
        <Volume2 className="h-5 w-5" />
        {t.lesson.listen}
      </button>
      <button
        type="button"
        onClick={() => speakEnglish(text, 0.7)}
        className="rounded-xl border-2 px-4 py-2 font-semibold hover:bg-slate-50 dark:hover:bg-accent"
      >
        {t.lesson.listenSlow}
      </button>
    </div>
  );
};

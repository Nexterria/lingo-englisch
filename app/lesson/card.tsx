import { useCallback } from "react";

import { Volume2 } from "lucide-react";
import Image from "next/image";
import { useKey } from "react-use";

import { challenges } from "@/db/schema";
import { isEnglish, playAudio, speakEnglish } from "@/lib/speech";
import { cn } from "@/lib/utils";

type CardProps = {
  id: number;
  text: string;
  imageSrc: string | null;
  audioSrc: string | null;
  shortcut: string;
  selected?: boolean;
  onClick: () => void;
  status?: "correct" | "wrong" | "none";
  disabled?: boolean;
  type: (typeof challenges.$inferSelect)["type"];
};

export const Card = ({
  text,
  imageSrc,
  audioSrc,
  shortcut,
  selected,
  onClick,
  status,
  disabled,
  type,
}: CardProps) => {
  // SELECT answers are English and are read aloud. ASSIST answers are
  // translations (German/Persian), so they stay silent.
  const speaks = type === "SELECT" && isEnglish(text);

  const handleClick = useCallback(() => {
    if (disabled) return;

    if (speaks) {
      if (audioSrc) playAudio(audioSrc, () => speakEnglish(text));
      else speakEnglish(text);
    }
    onClick();
  }, [disabled, onClick, audioSrc, text, speaks]);

  useKey(shortcut, handleClick, {}, [handleClick]);

  const emoji = imageSrc?.startsWith("emoji:") ? imageSrc.slice(6) : null;

  return (
    <div
      onClick={handleClick}
      className={cn(
        "h-full cursor-pointer rounded-2xl border-2 border-b-4 bg-white p-4 transition hover:bg-slate-50 active:border-b-2 lg:p-6",
        selected && "border-sky-300 bg-sky-100 hover:bg-sky-100",
        selected &&
          status === "correct" &&
          "border-emerald-300 bg-emerald-100 hover:bg-emerald-100",
        selected &&
          status === "wrong" &&
          "border-rose-300 bg-rose-100 hover:bg-rose-100",
        disabled && "pointer-events-none hover:bg-white",
        type === "ASSIST" && "w-full lg:p-3"
      )}
    >
      {emoji && (
        <div
          aria-hidden
          className="mb-3 flex aspect-square max-h-[80px] w-full items-center justify-center text-[56px] leading-none lg:max-h-[130px] lg:text-[96px]"
        >
          {emoji}
        </div>
      )}
      {imageSrc && !emoji && (
        <div className="relative mb-4 aspect-square max-h-[80px] w-full lg:max-h-[150px]">
          <Image src={imageSrc} fill alt={text} className="object-contain" />
        </div>
      )}

      <div
        className={cn(
          "flex items-center justify-between gap-2",
          type === "ASSIST" && "flex-row-reverse"
        )}
      >
        {type === "ASSIST" && <div aria-hidden />}
        <p
          dir={isEnglish(text) ? "ltr" : "rtl"}
          lang={isEnglish(text) ? (speaks ? "en" : undefined) : "fa"}
          className={cn(
            "flex items-center gap-1.5 text-sm text-neutral-600 lg:text-base",
            selected && "text-sky-500",
            selected && status === "correct" && "text-emerald-500",
            selected && status === "wrong" && "text-rose-500"
          )}
        >
          {speaks && (
            <Volume2 aria-hidden className="h-4 w-4 shrink-0 opacity-40" />
          )}
          {text}
        </p>

        <div
          className={cn(
            "flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-lg border-2 text-xs font-semibold text-neutral-400 lg:h-[30px] lg:w-[30px] lg:text-[15px]",
            selected && "border-sky-300 text-sky-500",
            selected &&
              status === "correct" &&
              "border-emerald-500 text-emerald-500",
            selected && status === "wrong" && "border-rose-500 text-rose-500"
          )}
        >
          {shortcut}
        </div>
      </div>
    </div>
  );
};

import { useCallback } from "react";

import { Volume2 } from "lucide-react";
import { useKey } from "react-use";

import { challenges } from "@/db/schema";
import { isEnglish, pronounce } from "@/lib/speech";
import { cn } from "@/lib/utils";

type CardProps = {
  id: number;
  text: string;
  imageSrc?: string | null;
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
  const speaks = (type === "SELECT" || type === "LISTEN") && isEnglish(text);

  const handleClick = useCallback(() => {
    if (disabled) return;

    if (speaks) pronounce(text, audioSrc);
    onClick();
  }, [disabled, onClick, audioSrc, text, speaks]);

  useKey(shortcut, handleClick, {}, [handleClick]);

  return (
    <div
      onClick={handleClick}
      className={cn(
        "h-full cursor-pointer rounded-2xl border-2 border-b-4 bg-card p-4 transition hover:bg-muted active:border-b-2 lg:p-6",
        selected && "border-lingo-info bg-lingo-infoSoft hover:bg-lingo-infoSoft",
        selected &&
          status === "correct" &&
          "border-lingo-success bg-lingo-successSoft hover:bg-lingo-successSoft",
        selected &&
          status === "wrong" &&
          "border-lingo-danger bg-lingo-dangerSoft hover:bg-lingo-dangerSoft",
        disabled && "pointer-events-none hover:bg-card",
        type === "ASSIST" && "w-full lg:p-3"
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2",
          type === "ASSIST" && "justify-start"
        )}
      >
        <p
          dir={isEnglish(text) ? "ltr" : "rtl"}
          lang={isEnglish(text) ? (speaks ? "en" : undefined) : "fa"}
          className={cn(
            "flex items-center gap-1.5 text-sm text-muted-foreground lg:text-base",
            selected && "text-lingo-info",
            selected && status === "correct" && "text-lingo-success",
            selected && status === "wrong" && "text-lingo-danger"
          )}
        >
          {speaks && (
            <Volume2 aria-hidden className="h-4 w-4 shrink-0 opacity-40" />
          )}
          {text}
        </p>
      </div>
    </div>
  );
};

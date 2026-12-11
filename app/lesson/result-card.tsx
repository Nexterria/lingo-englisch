import Image from "next/image";

import { formatNumber, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ResultCardProps = {
  value: number;
  variant: "points" | "hearts";
};

export const ResultCard = ({ value, variant }: ResultCardProps) => {
  const imageSrc = variant === "points" ? "/points.svg" : "/heart.svg";

  return (
    <div
      className={cn(
        "w-full rounded-2xl border-2",
        variant === "points" && "border-lingo-gold bg-lingo-gold",
        variant === "hearts" && "border-lingo-danger bg-lingo-danger"
      )}
    >
      <div
        className={cn(
          "rounded-t-xl p-1.5 text-center text-xs font-bold uppercase text-white",
          variant === "points" && "bg-lingo-gold",
          variant === "hearts" && "bg-lingo-danger"
        )}
      >
        {variant === "hearts" ? t.lesson.heartsLeft : t.lesson.totalXp}
      </div>

      <div
        className={cn(
          "flex items-center justify-center rounded-2xl bg-white p-6 text-lg font-bold",
          variant === "points" && "text-lingo-gold",
          variant === "hearts" && "text-lingo-danger"
        )}
      >
        <Image
          src={imageSrc}
          alt=""
          height={30}
          width={30}
          className="me-1.5"
        />
        {formatNumber(value)}
      </div>
    </div>
  );
};

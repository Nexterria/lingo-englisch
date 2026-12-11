"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { t } from "@/lib/i18n";

type TipsButtonProps = {
  explanation?: string | null;
};

export const TipsButton = ({ explanation }: TipsButtonProps) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-bold ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 uppercase tracking-wide border-2 border-b-[5px] active:translate-y-[1px] active:border-b-4 dark:border-border dark:bg-card dark:text-card-foreground dark:hover:bg-accent h-10 px-4 shrink-0 border-white/60 bg-white/15 text-white hover:bg-white/25"
          type="button"
        >
          Tipps
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tipps</DialogTitle>
          <DialogDescription>{t.lesson.hintTip}</DialogDescription>
        </DialogHeader>
        {explanation ? (
          <p className="rounded-xl border border-border bg-muted/40 p-3 text-sm text-foreground">
            {explanation}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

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
          className="inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-bold ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border-2 border-b-[5px] active:translate-y-[1px] active:border-b-4 h-10 px-4 shrink-0 border-border bg-card text-card-foreground hover:bg-accent"
          type="button"
        >
          {t.learn.tips}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.learn.tips}</DialogTitle>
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

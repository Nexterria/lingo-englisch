"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Repeat2 } from "lucide-react";

import { addWordToReview } from "@/actions/review";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export const ReviewButton = ({ wordId }: { wordId: number }) => {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className="h-11 min-w-11 shrink-0 gap-1 px-2"
      disabled={pending}
      aria-label={t.words.addToReview}
      title={t.words.addToReview}
      onClick={() =>
        startTransition(() => {
          addWordToReview(wordId)
            .then(() => toast.success(t.words.addedToReview))
            .catch(() => toast.error(t.errors.generic));
        })
      }
    >
      <Repeat2 className="h-4 w-4" aria-hidden />
      <span className="hidden md:inline">{t.words.addToReview}</span>
    </Button>
  );
};

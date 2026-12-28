"use client";

import { CheckCircle, XCircle } from "lucide-react";
import { useKey, useMedia } from "react-use";

import { GlossText } from "@/components/gloss";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

const PERSIAN = /[\u0600-\u06FF]/;

type FooterProps = {
  onCheckAction: () => void;
  status: "correct" | "wrong" | "none" | "completed";
  disabled?: boolean;
  lessonId?: number;
  /** where "practice again" leads when there is no lesson (vocab quiz) */
  practiceAgainHref?: string;
  explanation?: string | null;
  correctAnswer?: string | null;
};

export const Footer = ({
  onCheckAction,
  status,
  disabled,
  lessonId,
  practiceAgainHref,
  explanation,
  correctAnswer,
}: FooterProps) => {
  const againHref =
    lessonId !== undefined ? `/lesson/${lessonId}` : practiceAgainHref;
  const router = useRouter();

  useKey("Enter", onCheckAction, {}, [onCheckAction]);
  const isMobile = useMedia("(max-width: 1024px)");

  return (
    <footer
      className={cn(
        "min-h-[100px] border-t-2 lg:min-h-[140px]",
        status === "correct" && "border-transparent bg-emerald-100",
        status === "wrong" && "border-transparent bg-rose-100"
      )}
    >
      {explanation && (status === "correct" || status === "wrong") && (
        <div className="mx-auto max-w-[1140px] px-6 pt-4 lg:px-10">
          <div className="rounded-xl bg-white/70 p-3 text-neutral-700 dark:bg-card dark:text-card-foreground">
            <p className="text-sm font-bold">{t.lesson.explanation}</p>
            <p
              dir={PERSIAN.test(explanation) ? "rtl" : "ltr"}
              lang={PERSIAN.test(explanation) ? "fa" : "en"}
              className="text-base leading-loose"
            >
              <GlossText
                text={explanation}
                base={PERSIAN.test(explanation) ? "rtl" : "ltr"}
              />
            </p>
          </div>
        </div>
      )}
      {status === "wrong" && correctAnswer && (
        <div className="mx-auto max-w-[1140px] px-6 pt-3 lg:px-10">
          <div className="rounded-xl border border-rose-200 bg-white/80 p-3 text-neutral-700 dark:border-rose-500/40 dark:bg-card dark:text-card-foreground">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-200">
              {t.lesson.correctAnswer}
            </p>
            <p
              dir={PERSIAN.test(correctAnswer) ? "rtl" : "ltr"}
              lang={PERSIAN.test(correctAnswer) ? "fa" : "en"}
              className="text-base leading-loose"
            >
              <GlossText
                text={correctAnswer}
                base={PERSIAN.test(correctAnswer) ? "rtl" : "ltr"}
                enabled={false}
              />
            </p>
          </div>
        </div>
      )}
      <div className="mx-auto flex h-[100px] max-w-[1140px] items-center justify-between px-6 lg:h-[140px] lg:px-10">
        {status === "correct" && (
          <div className="flex items-center text-base font-bold text-emerald-500 lg:text-2xl">
            <CheckCircle className="me-4 h-6 w-6 lg:h-10 lg:w-10" />
            {t.lesson.correct}
          </div>
        )}

        {status === "wrong" && (
          <div className="flex items-center text-base font-bold text-rose-500 lg:text-2xl">
            <XCircle className="me-4 h-6 w-6 lg:h-10 lg:w-10" />
            {t.lesson.wrong}
          </div>
        )}

        {status === "completed" && againHref && (
          <Button
            variant="default"
            size={isMobile ? "sm" : "lg"}
            onClick={() => router.push(againHref)}
          >
            {t.lesson.practiceAgain}
          </Button>
        )}

        <Button
          disabled={disabled}
          aria-disabled={disabled}
          className="ms-auto"
          onClick={onCheckAction}
          size={isMobile ? "sm" : "lg"}
          variant={status === "wrong" ? "danger" : "secondary"}
        >
          {status === "none" && t.lesson.check}
          {status === "correct" && t.lesson.next}
          {status === "wrong" && t.lesson.retry}
          {status === "completed" && t.lesson.continue}
        </Button>
      </div>
    </footer>
  );
};

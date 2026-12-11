"use client";

import { MessageSquareText, Volume2 } from "lucide-react";

import { GlossText } from "@/components/gloss";
import { t } from "@/lib/i18n";
import { isEnglish, speakEnglish } from "@/lib/speech";

type QuestionBubbleProps = {
  question: string;
  /** Show word hints (tap/hover) for English words. */
  hints?: boolean;
};

export const QuestionBubble = ({
  question,
  hints = false,
}: QuestionBubbleProps) => {
  return (
    <div className="mb-6 flex items-center gap-x-4">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-50/20 dark:text-brand-200 lg:h-14 lg:w-14">
        <MessageSquareText className="h-5 w-5 lg:h-7 lg:w-7" />
      </span>

      <div className="relative rounded-xl border-2 px-4 py-2 text-base lg:text-lg">
        <GlossText text={question} enabled={hints} />
        {isEnglish(question) && (
          <button
            type="button"
            onClick={() => speakEnglish(question)}
            className="ms-2 inline-flex align-middle text-brand-500 hover:opacity-75"
            aria-label={t.lesson.listen}
          >
            <Volume2 className="h-5 w-5" />
          </button>
        )}

        <div
          className="absolute -start-3 top-1/2 h-0 w-0 -translate-y-1/2 rotate-90 transform border-x-8 border-t-8 border-x-transparent rtl:-rotate-90"
          aria-hidden
        />
      </div>
    </div>
  );
};

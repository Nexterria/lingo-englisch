"use client";

import { Volume2 } from "lucide-react";
import Image from "next/image";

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
      <Image
        src="/mascot.svg"
        alt=""
        height={60}
        width={60}
        className="hidden lg:block"
      />
      <Image
        src="/mascot.svg"
        alt=""
        height={40}
        width={40}
        className="block lg:hidden"
      />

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

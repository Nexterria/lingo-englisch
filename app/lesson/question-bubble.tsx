"use client";

import { Volume2 } from "lucide-react";
import Image from "next/image";

import { MixedText } from "@/components/mixed-text";
import { t } from "@/lib/i18n";
import { isEnglish, speakEnglish } from "@/lib/speech";

type QuestionBubbleProps = {
  question: string;
};

export const QuestionBubble = ({ question }: QuestionBubbleProps) => {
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

      <div className="relative rounded-xl border-2 px-4 py-2 text-sm lg:text-base">
        <MixedText text={question} />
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

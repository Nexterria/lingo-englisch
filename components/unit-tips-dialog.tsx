"use client";

import { Fragment, useState } from "react";

import { Volume2 } from "lucide-react";

import { GlossText } from "@/components/gloss";
import { MixedText } from "@/components/mixed-text";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { unitTips } from "@/db/schema";
import { locale, t } from "@/lib/i18n";
import { speakEnglish } from "@/lib/speech";

type Tip = typeof unitTips.$inferSelect;

const inlineMarkdown = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index}>
        <GlossText text={part.slice(2, -2)} base="rtl" />
      </strong>
    ) : (
      <Fragment key={index}>
        <GlossText text={part} base="rtl" />
      </Fragment>
    )
  );

const TipBody = ({ body }: { body: string }) => (
  <div dir="rtl" lang="fa" className="space-y-2 leading-8">
    {body.split(/\r?\n/).map((line, index) =>
      line.startsWith("- ") ? (
        <ul key={index} className="list-disc ps-6">
          <li>{inlineMarkdown(line.slice(2))}</li>
        </ul>
      ) : (
        <p key={index}>{inlineMarkdown(line)}</p>
      )
    )}
  </div>
);

export const UnitTipsDialog = ({ tips }: { tips: Tip[] }) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const tip = tips[activeIndex];

  if (!tip) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) setActiveIndex(0);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="default"
          className="shrink-0 border-white/60 bg-white/15 text-white hover:bg-white/25"
        >
          {t.learn.tips}
        </Button>
      </DialogTrigger>
      <DialogContent dir="rtl" className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            <MixedText text={tip.titleFa} base="rtl" />
          </DialogTitle>
        </DialogHeader>
        <TipBody body={tip.bodyFa} />
        <div className="rounded-xl bg-muted/50 p-3" dir="rtl">
          <p lang="en" dir="ltr" className="flex items-center gap-2 font-bold">
            <span>
              <GlossText text={tip.exampleEn} base="ltr" />
            </span>
            <button
              type="button"
              onClick={() => speakEnglish(tip.exampleEn)}
              className="text-brand-600 hover:opacity-75"
              aria-label={t.lesson.listen}
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </p>
          <p lang="fa" className="mt-1">
            <MixedText text={tip.exampleFa} base="rtl" />
          </p>
        </div>
        {tips.length > 1 && (
          <div
            className="flex items-center justify-between gap-2"
            dir={locale.dir}
          >
            <Button
              type="button"
              size="sm"
              variant="default"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((index) => index - 1)}
            >
              {t.learn.previousTip}
            </Button>
            <span className="text-sm text-muted-foreground">
              {t.learn.tipCounter(String(activeIndex + 1), String(tips.length))}
            </span>
            <Button
              type="button"
              size="sm"
              variant="default"
              disabled={activeIndex === tips.length - 1}
              onClick={() => setActiveIndex((index) => index + 1)}
            >
              {t.learn.nextTip}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

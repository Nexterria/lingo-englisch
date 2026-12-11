import Link from "next/link";
import { notFound } from "next/navigation";

import { FeedWrapper } from "@/components/feed-wrapper";
import { GrammarReadMarker } from "@/components/grammar-read-marker";
import { Button } from "@/components/ui/button";
import { getGrammarPracticeChallenges, getGrammarTopicBySlug } from "@/db/queries";
import { t } from "@/lib/i18n";

import { SpeakButton } from "./speak-button";

type GrammarTopicPageProps = {
  params: Promise<{ slug: string }>;
};

const GrammarTopicPage = async ({ params }: GrammarTopicPageProps) => {
  const { slug } = await params;
  const [topic, practice] = await Promise.all([
    getGrammarTopicBySlug(slug),
    getGrammarPracticeChallenges(slug, 1),
  ]);
  if (!topic) notFound();

  const hasPractice = (practice?.challenges.length ?? 0) > 0;
  const grammarTexts = t.grammar ?? {
    examples: "مثال‌ها",
    mistakes: "خطاهای رایج",
    practice: "تمرین",
    read: "خوانده شد",
    markRead: "علامت‌گذاری به‌عنوان خوانده‌شده",
    markUnread: "علامت‌گذاری به‌عنوان خوانده‌نشده",
    autoUnverified: "این محتوا خودکار ساخته شده و هنوز بررسی نشده است.",
    more: "مطالعه بیشتر",
    showDeExplanation: "نمایش توضیح آلمانی",
    noPractice: "هنوز تمرین مرتبطی برای این موضوع وجود ندارد.",
    back: "بازگشت به گرامر",
  };
  const markerLabels = {
    read: grammarTexts.read,
    markRead: grammarTexts.markRead,
    markUnread: grammarTexts.markUnread,
  };

  return (
    <div className="px-6">
      <FeedWrapper>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <Link href="/grammar" className="text-sm text-brand-600 hover:underline">
              {grammarTexts.back}
            </Link>
            <h1 className="mt-1 text-2xl font-bold text-neutral-800">{topic.titleFa}</h1>
            <p className="text-sm text-muted-foreground" dir="ltr">
              {topic.level} · {topic.titleEn}
            </p>
          </div>
          <GrammarReadMarker
            slug={topic.slug}
            autoMark
            labels={markerLabels}
          />
        </div>

        <p dir="rtl" lang="fa" className="mb-4 rounded-2xl border-2 bg-white p-4 leading-loose dark:bg-card">
          {topic.summaryFa}
        </p>
        <p dir="rtl" lang="fa" className="mb-4 rounded-2xl border-2 bg-white p-4 leading-loose dark:bg-card">
          {topic.explanationFa}
        </p>

        {topic.explanationDe && (
          <details className="mb-4 rounded-2xl border-2 bg-white p-4 dark:bg-card">
            <summary className="cursor-pointer font-bold text-brand-700 dark:text-brand-200">
              {grammarTexts.showDeExplanation}
            </summary>
            <p className="mt-3 leading-relaxed text-neutral-700 dark:text-card-foreground">
              {topic.explanationDe}
            </p>
          </details>
        )}

        {topic.validationStatus !== "verified" && (
          <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700 dark:border-amber-500/60 dark:bg-amber-500/10 dark:text-amber-200">
            {grammarTexts.autoUnverified}
          </p>
        )}

        {topic.examples.length > 0 && (
          <section className="mb-6">
            <h2 className="mb-2 text-lg font-bold">{grammarTexts.examples}</h2>
            <ul className="space-y-2">
              {topic.examples.map((example) => (
                <li
                  key={example.id}
                  className="rounded-xl border-2 bg-white p-3 dark:bg-card"
                >
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <p dir="ltr" lang="en" className="font-semibold text-neutral-800 dark:text-card-foreground">
                      {example.en}
                    </p>
                    <SpeakButton text={example.en} />
                  </div>
                  <p dir="rtl" lang="fa" className="text-neutral-700 dark:text-card-foreground">
                    {example.fa}
                  </p>
                  {example.noteFa && (
                    <p dir="rtl" lang="fa" className="mt-1 text-xs text-muted-foreground">
                      {example.noteFa}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {topic.mistakes.length > 0 && (
          <section className="mb-6">
            <h2 className="mb-2 text-lg font-bold">{grammarTexts.mistakes}</h2>
            <ul className="space-y-2">
              {topic.mistakes.map((mistake) => (
                <li
                  key={mistake.id}
                  className="rounded-xl border-2 bg-white p-3 dark:bg-card"
                >
                  <p dir="ltr" className="font-semibold text-rose-600">
                    {mistake.wrongEn}
                  </p>
                  <p dir="ltr" className="font-semibold text-emerald-600">
                    {mistake.rightEn}
                  </p>
                  <p dir="rtl" lang="fa" className="mt-1 text-neutral-700 dark:text-card-foreground">
                    {mistake.whyFa}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          {hasPractice ? (
            <Button asChild size="lg" variant="secondary">
              <Link href={`/grammar/${topic.slug}/practice`}>{grammarTexts.practice}</Link>
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">{grammarTexts.noPractice}</p>
          )}
          {topic.moreUrl && (
            <Button asChild size="lg" variant="secondaryOutline">
              <a href={topic.moreUrl} target="_blank" rel="noreferrer">
                {grammarTexts.more}
              </a>
            </Button>
          )}
        </div>
      </FeedWrapper>
    </div>
  );
};

export default GrammarTopicPage;

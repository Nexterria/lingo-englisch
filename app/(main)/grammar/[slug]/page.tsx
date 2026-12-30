import Link from "next/link";
import { notFound } from "next/navigation";

import { Page } from "@/components/ui/page-header";
import { GrammarReadMarker } from "@/components/grammar-read-marker";
import { Button } from "@/components/ui/button";
import { getGrammarPracticeChallenges, getGrammarTopicBySlug } from "@/db/queries";
import { MixedText } from "@/components/mixed-text";
import { Card } from "@/components/ui/card";
import { t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { GRAMMAR } from "@/lib/practice/content";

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

  const own = GRAMMAR[slug];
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
    <Page>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <Link href="/grammar" className="text-sm text-brand-600 hover:underline">
              {grammarTexts.back}
            </Link>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{topic.titleFa}</h1>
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

        <p dir="rtl" lang="fa" className="mb-4 rounded-2xl border border-border bg-card p-4 leading-loose">
          {topic.summaryFa}
        </p>
        <p dir="rtl" lang="fa" className="mb-4 rounded-2xl border border-border bg-card p-4 leading-loose">
          {topic.explanationFa}
        </p>

        {topic.explanationDe && (
          <details className="mb-4 rounded-2xl border border-border bg-card p-4">
            <summary className="cursor-pointer font-bold text-brand-700">
              {grammarTexts.showDeExplanation}
            </summary>
            <p className="mt-3 leading-relaxed text-foreground">
              {topic.explanationDe}
            </p>
          </details>
        )}

        {topic.validationStatus !== "verified" && (
          <p className="mb-4 rounded-xl border border-lingo-gold bg-lingo-goldSoft px-3 py-2 text-sm font-semibold text-lingo-goldForeground">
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
                  className="rounded-xl border border-border bg-card p-3"
                >
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <p dir="ltr" lang="en" className="font-semibold text-foreground">
                      {example.en}
                    </p>
                    <SpeakButton text={example.en} />
                  </div>
                  <p dir="rtl" lang="fa" className="text-foreground">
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
                  className="rounded-xl border border-border bg-card p-3"
                >
                  <p dir="ltr" className="font-semibold text-lingo-danger">
                    {mistake.wrongEn}
                  </p>
                  <p dir="ltr" className="font-semibold text-lingo-success">
                    {mistake.rightEn}
                  </p>
                  <p dir="rtl" lang="fa" className="mt-1 text-foreground">
                    {mistake.whyFa}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {own && (
          <section className="mb-6 grid gap-3 sm:grid-cols-2">
            {[
              { title: p.grammar.negative, pair: own.negative },
              { title: p.grammar.ask, pair: own.ask },
            ].map(({ title, pair }) => (
              <Card key={title}>
                <h2 className="mb-2 font-extrabold">{title}</h2>
                <div className="flex items-start justify-between gap-2">
                  <p dir="ltr" lang="en" className="font-semibold">
                    {pair.en}
                  </p>
                  <SpeakButton text={pair.en} />
                </div>
                <p dir="rtl" lang="fa">
                  {pair.fa}
                </p>
              </Card>
            ))}
            <Card className="sm:col-span-2">
              <h2 className="mb-2 font-extrabold">{p.grammar.compare}</h2>
              <p dir="rtl" lang="fa" className="leading-loose">
                <MixedText text={own.compareFa} base="rtl" />
              </p>
            </Card>
            <p className="text-sm text-muted-foreground sm:col-span-2">
              {p.unverified}
            </p>
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          {own && (
            <Button asChild size="lg" variant="primary">
              <Link href={`/practice/grammar/${topic.slug}`}>
                {p.grammar.practise}
              </Link>
            </Button>
          )}
          <Button asChild size="lg">
            <Link href="/chat?mode=grammar">💬 {t.chat.modes.grammar}</Link>
          </Button>
          {hasPractice ? (
            <Button asChild size="lg" variant="secondary">
              <Link href={`/grammar/${topic.slug}/practice`}>{grammarTexts.practice}</Link>
            </Button>
          ) : own ? null : (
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
      </Page>
  );
};

export default GrammarTopicPage;

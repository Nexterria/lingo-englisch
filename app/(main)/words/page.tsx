import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";

import { FeedWrapper } from "@/components/feed-wrapper";
import {
  GlossaryProvider,
  GlossEntryView,
  GlossText,
} from "@/components/gloss";
import db from "@/db/drizzle";
import { words } from "@/db/schema";
import { normalizeWord } from "@/lib/gloss-tokens";
import { getGlossary } from "@/lib/glossary";
import { formatNumber, locale, t } from "@/lib/i18n";
import { TOPICS } from "@/lib/topics";
import { cn } from "@/lib/utils";

import { PlayButton } from "./play-button";
import { ReviewButton } from "./review-button";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PAGE_SIZE = 60;

type WordsPageProps = {
  searchParams: Promise<{
    q?: string;
    level?: string;
    topic?: string;
    n?: string;
  }>;
};

const WordsPage = async ({ searchParams }: WordsPageProps) => {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const level = LEVELS.includes(params.level ?? "") ? params.level : undefined;
  const topic = params.topic && TOPICS[params.topic] ? params.topic : undefined;
  const limit = Math.min(Number(params.n) || PAGE_SIZE, 2000);

  const where = and(
    level ? eq(words.level, level) : undefined,
    topic ? eq(words.category, topic) : undefined,
    q
      ? or(ilike(words.english, `${q}%`), ilike(words.meaningFa, `%${q}%`))
      : undefined
  );

  const [list, [{ count }]] = await Promise.all([
    db
      .select()
      .from(words)
      .where(where)
      .orderBy(
        sql`array_position(array['A1','A2','B1','B2','C1','C2'], ${words.level})`,
        asc(words.english)
      )
      .limit(limit),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(words)
      .where(where),
  ]);

  // Look the search up as written (also "went", "children", phrases)
  const lookup = q ? await getGlossary([q]) : {};
  const found = lookup[q.split(/\s+/).map(normalizeWord).join(" ")] ?? [];
  const glossary = await getGlossary(list.map((w) => w.exampleEn));

  const link = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { q: q || undefined, level, topic, ...changes };
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, v);
    return `/words?${next.toString()}`;
  };

  return (
    <div className="px-6">
      <FeedWrapper>
        <h1 className="text-2xl font-bold text-neutral-800">{t.words.title}</h1>
        <p className="mb-6 text-muted-foreground">{t.words.subtitle}</p>

        <form action="/words" className="mb-4 flex flex-wrap gap-2">
          {level && <input type="hidden" name="level" value={level} />}
          {topic && <input type="hidden" name="topic" value={topic} />}
          <input
            name="q"
            defaultValue={q}
            placeholder={t.words.search}
            className="w-full min-w-0 flex-1 rounded-xl border-2 border-slate-200 bg-transparent px-4 py-2 outline-none focus:border-brand-400"
          />
        </form>

        <div
          className="mb-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap"
          dir="ltr"
        >
          {[undefined, ...LEVELS].map((l) => (
            <Link
              key={l ?? "all"}
              href={link({ level: l })}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-xl border-2 px-3 py-1 text-sm font-bold",
                level === l
                  ? "border-brand-500 bg-brand-50 text-brand-600"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              )}
            >
              {l ?? t.words.allLevels}
            </Link>
          ))}
        </div>

        <div className="-mx-6 mb-6 flex gap-1.5 overflow-x-auto px-6 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <Link
            href={link({ topic: undefined })}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-sm",
              !topic
                ? "border-brand-500 bg-brand-50 text-brand-600"
                : "border-slate-200 text-slate-500"
            )}
          >
            {t.words.allTopics}
          </Link>
          {Object.entries(TOPICS).map(([slug, info]) => (
            <Link
              key={slug}
              href={link({ topic: slug })}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-sm",
                topic === slug
                  ? "border-brand-500 bg-brand-50 text-brand-600"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              )}
            >
              {info.icon} {locale.lang === "fa" ? info.fa : info.de}
            </Link>
          ))}
        </div>

        {found.length > 0 && (
          <section className="dark:border-brand-800 dark:bg-brand-950/30 mb-6 rounded-2xl border-2 border-brand-200 bg-brand-50/50 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-600">
              {t.words.lookup}
            </p>
            <div className="divide-y">
              {found.map((entry) => (
                <GlossEntryView key={entry.term} entry={entry} />
              ))}
            </div>
          </section>
        )}

        <p className="mb-3 text-sm text-muted-foreground">
          {t.words.count(formatNumber(count))}
        </p>

        {list.length === 0 && (
          <p className="text-muted-foreground">{t.words.empty}</p>
        )}

        <GlossaryProvider glossary={glossary}>
          <ul className="divide-y-2 divide-slate-100 rounded-2xl border-2">
            {list.map((w) => (
              <li key={w.id} className="flex gap-3 p-3 sm:p-4">
                {w.emoji && (
                  <div className="w-8 shrink-0 pt-1 text-center text-2xl leading-none sm:w-10 sm:text-3xl">
                    {w.emoji}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5"
                      dir="ltr"
                    >
                      <span
                        lang="en"
                        className="break-words text-lg font-bold text-neutral-800"
                      >
                        {w.english}
                      </span>
                      {w.ipa && (
                        <span className="text-sm text-slate-500">
                          /{w.ipa}/
                        </span>
                      )}
                      <span className="rounded-md bg-slate-100 px-1.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                        {w.level}
                      </span>
                      {w.partOfSpeech && (
                        <span className="text-xs italic text-slate-400">
                          {w.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <div className="-me-1 -mt-1 flex shrink-0 items-center">
                      <PlayButton
                        word={w.english}
                        audioUrl={w.audioUrl}
                        label={t.words.play}
                      />
                      <ReviewButton wordId={w.id} />
                    </div>
                  </div>
                  <p
                    dir="rtl"
                    lang="fa"
                    className="mt-1 text-start leading-relaxed text-neutral-700"
                  >
                    {w.meaningFa}
                  </p>
                  {w.exampleEn && (
                    <p
                      dir="ltr"
                      lang="en"
                      className="mt-1 text-sm italic text-slate-500"
                    >
                      <GlossText text={w.exampleEn} base="ltr" />
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </GlossaryProvider>

        {count > list.length && (
          <div className="my-6 flex justify-center">
            <Link
              href={link({ n: String(limit + PAGE_SIZE) })}
              className="rounded-xl border-2 border-b-4 px-6 py-2 font-bold text-brand-600 hover:bg-slate-50"
            >
              {t.words.more}
            </Link>
          </div>
        )}
      </FeedWrapper>
    </div>
  );
};

export default WordsPage;

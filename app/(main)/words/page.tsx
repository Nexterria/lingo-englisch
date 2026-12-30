import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";

import { Page } from "@/components/ui/page-header";
import {
  GlossaryProvider,
  GlossEntryView,
  GlossText,
} from "@/components/gloss";
import { chipClass, fieldClass } from "@/components/ui/field";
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
    <Page>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{t.words.title}</h1>
        <p className="mb-6 text-muted-foreground">{t.words.subtitle}</p>

        <form action="/words" className="mb-4 flex flex-wrap gap-2">
          {level && <input type="hidden" name="level" value={level} />}
          {topic && <input type="hidden" name="topic" value={topic} />}
          <input
            name="q"
            defaultValue={q}
            placeholder={t.words.search}
            className={cn(fieldClass, "min-w-0 flex-1")}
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
              className={cn(chipClass(level === l), "shrink-0")}
            >
              {l ?? t.words.allLevels}
            </Link>
          ))}
        </div>

        <div className="-mx-6 mb-6 flex gap-1.5 overflow-x-auto px-6 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <Link
            href={link({ topic: undefined })}
            className={cn(chipClass(!topic), "shrink-0")}
          >
            {t.words.allTopics}
          </Link>
          {Object.entries(TOPICS).map(([slug, info]) => (
            <Link
              key={slug}
              href={link({ topic: slug })}
              className={cn(chipClass(topic === slug), "shrink-0")}
            >
              {locale.lang === "fa" ? info.fa : info.de}
            </Link>
          ))}
        </div>

        {found.length > 0 && (
          <section className="mb-6 rounded-2xl border-2 border-brand-200 bg-brand-50/50 p-4">
            <p className="mb-2 text-xs font-bold text-brand-600">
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
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {list.map((w) => (
              <li key={w.id} className="flex gap-3 p-3 sm:p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5"
                      dir="ltr"
                    >
                      <span
                        lang="en"
                        className="break-words text-lg font-bold text-foreground"
                      >
                        {w.english}
                      </span>
                      {w.ipa && (
                        <span className="text-sm text-muted-foreground">
                          /{w.ipa}/
                        </span>
                      )}
                      <span className="rounded-md bg-muted px-1.5 text-xs font-bold text-muted-foreground">
                        {w.level}
                      </span>
                      {w.partOfSpeech && (
                        <span className="text-xs italic text-muted-foreground">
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
                    className="mt-1 text-start leading-relaxed text-foreground"
                  >
                    {w.meaningFa}
                  </p>
                  {w.exampleEn && (
                    <p
                      dir="ltr"
                      lang="en"
                      className="mt-1 text-sm italic text-muted-foreground"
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
              className={chipClass(false)}
            >
              {t.words.more}
            </Link>
          </div>
        )}
      </Page>
  );
};

export default WordsPage;

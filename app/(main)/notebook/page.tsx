import Link from "next/link";
import { desc, eq, inArray, sql } from "drizzle-orm";

import { ListenButton } from "@/components/practice/listen-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { chipClass } from "@/components/ui/field";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/tile-link";
import db from "@/db/drizzle";
import { getLearnerLevel } from "@/db/practice";
import { getDueReviewCount } from "@/db/queries";
import { diaryEntries, glossary, userMistakes, wordNotes } from "@/db/schema";
import { configuredProviders } from "@/lib/ai/providers";
import { auth } from "@/lib/auth";
import { p } from "@/lib/i18n/practice";
import { FAMILIES, levelRank, PHRASES } from "@/lib/practice/content";
import { situationById } from "@/lib/practice/situations";
import { locale } from "@/lib/i18n";

import { AddWord, Diary, MistakeRow, NoteRow } from "./notebook-forms";

export const metadata = { title: p.notebook.title };

const TABS = Object.keys(p.notebook.tabs) as (keyof typeof p.notebook.tabs)[];

const NotebookPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; c?: string }>;
}) => {
  const { tab: wanted, c: collection } = await searchParams;
  const tab = TABS.find((x) => x === wanted) ?? "words";
  return (
    <Page>
      <PageHeader title={p.notebook.title} />
      <nav aria-label={p.notebook.title} className="mb-8 flex flex-wrap gap-2">
        {TABS.map((x) => (
          <Link
            key={x}
            href={`/notebook?tab=${x}`}
            aria-current={x === tab ? "page" : undefined}
            className={chipClass(x === tab)}
          >
            {p.notebook.tabs[x]}
          </Link>
        ))}
      </nav>
      {tab === "words" ? (
        <Words collection={collection} />
      ) : tab === "mistakes" ? (
        <Mistakes />
      ) : tab === "diary" ? (
        <DiaryTab />
      ) : tab === "families" ? (
        <Families />
      ) : (
        <Phrases kind={tab} />
      )}
    </Page>
  );
};

const me = async () => (await auth()).userId ?? "";

const Words = async ({ collection }: { collection?: string }) => {
  const notes = await db
    .select()
    .from(wordNotes)
    .where(eq(wordNotes.userId, await me()))
    .orderBy(desc(wordNotes.id));
  const meanings = notes.length
    ? await db
        .select({ term: glossary.term, meaningsFa: glossary.meaningsFa })
        .from(glossary)
        .where(
          inArray(
            sql`lower(${glossary.term})`,
            notes.map((x) => x.term.toLowerCase())
          )
        )
    : [];
  const collections = [
    ...new Set(notes.map((x) => x.collection).filter(Boolean)),
  ].sort();
  return (
    <>
      <AddWord />
      {collections.length > 0 && (
        <nav className="mb-4 flex flex-wrap gap-2">
          <Link href="/notebook?tab=words" className={chipClass(!collection)}>
            {p.notebook.allCollections}
          </Link>
          {collections.map((c) => (
            <Link
              key={c}
              href={`/notebook?tab=words&c=${encodeURIComponent(c)}`}
              className={chipClass(c === collection)}
            >
              {c}
            </Link>
          ))}
        </nav>
      )}
      {notes.length === 0 && <EmptyState emoji="📒" text={p.notebook.wordsEmpty} />}
      <ul className="space-y-3">
        {notes
          .filter((x) => !collection || x.collection === collection)
          .map((note) => (
            <li key={note.id}>
              <NoteRow
                note={note}
                meaning={
                  meanings
                    .find((m) => m.term.toLowerCase() === note.term.toLowerCase())
                    ?.meaningsFa.slice(0, 2)
                    .join("، ") ?? ""
                }
              />
            </li>
          ))}
      </ul>
    </>
  );
};

const Mistakes = async () => {
  const [list, due] = await Promise.all([
    db
      .select()
      .from(userMistakes)
      .where(eq(userMistakes.userId, await me()))
      .orderBy(desc(userMistakes.id))
      .limit(200),
    getDueReviewCount(),
  ]);
  return (
    <>
      <p className="mb-4 max-w-prose text-muted-foreground">
        {p.notebook.mistakesText}
      </p>
      {due > 0 && (
        <Button asChild variant="primary" className="mb-6">
          <Link href="/review">{p.notebook.due(due)}</Link>
        </Button>
      )}
      {list.length === 0 && <EmptyState emoji="🧹" text={p.notebook.mistakesEmpty} />}
      <ul className="space-y-3">
        {list.map((m) => (
          <li key={m.id}>
            <MistakeRow id={m.id} wrong={m.wrong} right={m.right} why={m.why} />
          </li>
        ))}
      </ul>
    </>
  );
};

const DiaryTab = async () => {
  const entries = await db
    .select()
    .from(diaryEntries)
    .where(eq(diaryEntries.userId, await me()))
    .orderBy(desc(diaryEntries.entryDate))
    .limit(60);
  return (
    <Diary
      entries={entries.map(({ id, entryDate, content, fixes }) => ({
        id,
        entryDate,
        content,
        fixes,
      }))}
      ai={configuredProviders().length > 0}
    />
  );
};

const byLevel = <T extends { level: string }>(list: T[]) =>
  [...new Set(list.map((x) => x.level))]
    .sort((a, b) => levelRank(a) - levelRank(b))
    .map((level) => ({ level, items: list.filter((x) => x.level === level) }));

const Families = () => (
  <>
    <p className="mb-6 text-sm text-muted-foreground">{p.unverified}</p>
    {byLevel(FAMILIES).map(({ level, items }) => (
      <Section key={level} title={<bdi>{level}</bdi>}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((family) => (
            <li key={family.root}>
              <Card className="h-full">
                <p dir="rtl" lang="fa" className="mb-2 text-muted-foreground">
                  {family.meaningFa}
                </p>
                <ul dir="ltr" lang="en" className="flex flex-wrap gap-2">
                  {family.members.map((word) => (
                    <li key={word}>
                      <ListenButton text={word} label={word} />
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      </Section>
    ))}
  </>
);

const Phrases = async ({ kind }: { kind: keyof typeof PHRASES }) => {
  const level = await getLearnerLevel();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{p.unverified}</p>
        <Button asChild variant="primary">
          <Link href={`/notebook/practice?kind=${kind}`}>
            {p.notebook.practise}
          </Link>
        </Button>
      </div>
      {byLevel(PHRASES[kind]).map(({ level: l, items }) => (
        <Section
          key={l}
          title={
            <span className="flex items-center gap-2">
              <bdi>{l}</bdi>
              {l === level && <Badge tone="brand">{p.dash.level}</Badge>}
            </span>
          }
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((phrase) => {
              const situation = phrase.situation
                ? situationById(phrase.situation)
                : undefined;
              return (
                <li key={phrase.en}>
                  <Card className="h-full">
                    <div dir="ltr">
                      <ListenButton text={phrase.en} label={phrase.en} />
                    </div>
                    <p dir="rtl" lang="fa" className="mt-2">
                      {phrase.fa}
                    </p>
                    <p dir="ltr" lang="en" className="mt-1 text-muted-foreground">
                      {phrase.example}
                    </p>
                    {situation && (
                      <Link
                        href={`/situations/${situation.id}`}
                        className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-brand-600 hover:underline"
                      >
                        {situation.emoji} {p.notebook.inSituation}:{" "}
                        {situation.title[locale.lang]}
                      </Link>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        </Section>
      ))}
    </>
  );
};

export default NotebookPage;

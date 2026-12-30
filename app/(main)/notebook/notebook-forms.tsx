"use client";

import { useState, useSyncExternalStore, useTransition } from "react";

import { toast } from "sonner";

import {
  checkDiary,
  noteWord,
  removeMistake,
  removeNote,
  saveDiary,
  saveNote,
} from "@/actions/notebook";
import { ListenButton } from "@/components/practice/listen-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fieldClass } from "@/components/ui/field";
import { localDateKey } from "@/lib/daily-date";
import { locale, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { cn } from "@/lib/utils";

const useSave = () => {
  const [pending, start] = useTransition();
  const run = (work: () => Promise<unknown>) =>
    start(async () => {
      try {
        await work();
      } catch {
        toast.error(t.errors.generic);
      }
    });
  return [pending, run] as const;
};

export const AddWord = () => {
  const [word, setWord] = useState("");
  const [pending, run] = useSave();
  return (
    <form
      className="mb-6 flex flex-wrap gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          await noteWord(word);
          setWord("");
        });
      }}
    >
      <input
        dir="ltr"
        lang="en"
        maxLength={80}
        value={word}
        onChange={(event) => setWord(event.target.value)}
        aria-label={p.notebook.addWord}
        placeholder={p.notebook.addWord}
        className={cn(fieldClass, "min-w-0 flex-1 basis-48")}
      />
      <Button type="submit" variant="primary" disabled={pending || !/[A-Za-z]/.test(word)}>
        {p.notebook.add}
      </Button>
    </form>
  );
};

export const NoteRow = ({
  note,
  meaning,
}: {
  note: { id: number; term: string; example: string; collection: string };
  meaning: string;
}) => {
  const [example, setExample] = useState(note.example);
  const [collection, setCollection] = useState(note.collection);
  const [pending, run] = useSave();
  const changed = example !== note.example || collection !== note.collection;
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ListenButton text={note.term} label={note.term} />
        <span dir="rtl" lang="fa">
          {meaning}
        </span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr]">
        <input
          dir="ltr"
          lang="en"
          maxLength={300}
          value={example}
          onChange={(event) => setExample(event.target.value)}
          aria-label={`${p.notebook.example}: ${note.term}`}
          placeholder={p.notebook.example}
          className={fieldClass}
        />
        <input
          dir="auto"
          maxLength={40}
          value={collection}
          onChange={(event) => setCollection(event.target.value)}
          aria-label={`${p.notebook.collection}: ${note.term}`}
          placeholder={p.notebook.collection}
          className={fieldClass}
        />
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => run(() => removeNote(note.id))}
        >
          {p.notebook.remove}
        </Button>
        {changed && (
          <Button
            size="sm"
            variant="primary"
            disabled={pending}
            onClick={() =>
              run(async () => {
                await saveNote(note.id, example, collection);
                toast.success(p.notebook.saved);
              })
            }
          >
            {p.notebook.save}
          </Button>
        )}
      </div>
    </Card>
  );
};

const Fix = ({ wrong, right, why }: { wrong: string; right: string; why?: string | null }) => (
  <div className="min-w-0">
    <p dir="ltr" lang="en" className="text-lingo-danger line-through">
      {wrong}
    </p>
    <p dir="ltr" lang="en" className="font-bold text-lingo-success">
      {right}
    </p>
    {why && (
      <p dir="auto" className="mt-1 text-sm text-muted-foreground">
        {why}
      </p>
    )}
  </div>
);

export const MistakeRow = ({
  id,
  ...fix
}: {
  id: number;
  wrong: string;
  right: string;
  why: string | null;
}) => {
  const [pending, run] = useSave();
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <Fix {...fix} />
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => removeMistake(id))}>
        {p.notebook.remove}
      </Button>
    </Card>
  );
};

type Entry = {
  id: number;
  entryDate: string;
  content: string;
  fixes: { wrong: string; right: string; why: string }[] | null;
};

const never = () => () => {};

export const Diary = ({ entries, ai }: { entries: Entry[]; ai: boolean }) => {
  // the learner's day, not the day of the server
  const today = useSyncExternalStore(never, () => localDateKey(), () => "");
  const current = entries.find((e) => e.entryDate === today);
  return (
    <>
      {today && <TodayEntry key={today} entry={current} today={today} ai={ai} />}
      {entries.some((e) => e.entryDate !== today) && (
        <h2 className="mb-4 mt-10 text-xl font-extrabold">{p.notebook.diaryBefore}</h2>
      )}
      <ul className="space-y-3">
        {entries
          .filter((e) => e.entryDate !== today)
          .map((entry) => (
            <li key={entry.id}>
              <Card>
                <p className="mb-2 text-sm font-bold text-muted-foreground">
                  {new Date(`${entry.entryDate}T12:00:00`).toLocaleDateString(
                    locale.lang === "fa" ? "fa-IR" : "de-DE",
                    { dateStyle: "long" }
                  )}
                </p>
                <p dir="auto" className="whitespace-pre-wrap break-words">
                  {entry.content}
                </p>
                <Corrections entry={entry} ai={ai} />
              </Card>
            </li>
          ))}
      </ul>
    </>
  );
};

const TodayEntry = ({
  entry,
  today,
  ai,
}: {
  entry?: Entry;
  today: string;
  ai: boolean;
}) => {
  const [text, setText] = useState(entry?.content ?? "");
  const [pending, run] = useSave();
  return (
    <Card>
      <h2 className="font-extrabold">{p.notebook.diaryToday}</h2>
      <p>{p.notebook.diaryPrompt}</p>
      <p className="mb-3 text-sm text-muted-foreground">{p.notebook.diaryIdeas}</p>
      <textarea
        dir="auto"
        rows={5}
        maxLength={3000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label={p.notebook.diaryPrompt}
        className={fieldClass}
      />
      <Button
        className="mt-3"
        variant="primary"
        disabled={pending || !text.trim() || text.trim() === entry?.content}
        onClick={() =>
          run(async () => {
            await saveDiary(text, today);
            toast.success(p.notebook.saved);
          })
        }
      >
        {p.notebook.save}
      </Button>
      {entry && text.trim() === entry.content && <Corrections entry={entry} ai={ai} />}
    </Card>
  );
};

const Corrections = ({ entry, ai }: { entry: Entry; ai: boolean }) => {
  const [pending, run] = useSave();
  if (entry.fixes)
    return entry.fixes.length === 0 ? (
      <p className="mt-3 font-bold text-lingo-success">✓ {p.notebook.diaryClean}</p>
    ) : (
      <ul className="mt-4 space-y-3 border-t border-border pt-4">
        {entry.fixes.map((fix, i) => (
          <li key={i}>
            <Fix {...fix} />
          </li>
        ))}
      </ul>
    );
  if (!ai) return null;
  return (
    <div className="mt-4 border-t border-border pt-4">
      <Button
        disabled={pending}
        onClick={() =>
          run(async () => {
            const { error } = await checkDiary(entry.id);
            if (error) toast.error(p.notebook.diaryFail);
          })
        }
      >
        {pending ? p.tutor.making : p.notebook.diaryCheck}
      </Button>
      <p className="mt-2 text-sm text-muted-foreground">{p.notebook.diaryPrivacy}</p>
    </div>
  );
};

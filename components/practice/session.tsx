"use client";

import { useEffect, useRef, useState } from "react";

import { Volume2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { answerPractice, finishPractice, finishTest } from "@/actions/practice";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { localDateKey } from "@/lib/daily-date";
import { t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { diffWords, mistakeSpots, sameSentence } from "@/lib/practice/diff";
import type { PracticeItem } from "@/lib/practice/types";
import { pronounce, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";

import { SpeakTask } from "./speak-task";

const PERSIAN = /[\u0600-\u06FF]/;
const XP = 5;

export const ListenButtons = ({ text }: { text: string }) => (
  <div className="flex flex-wrap gap-2">
    <Button type="button" variant="primaryOutline" onClick={() => pronounce(text)}>
      <Volume2 className="h-5 w-5" aria-hidden /> {p.practice.listen}
    </Button>
    <Button type="button" variant="ghost" onClick={() => pronounce(text, null, 0.6)}>
      🐢 {p.practice.slow}
    </Button>
  </div>
);

export type SessionTest = {
  game: "checkpoint" | "final" | "builder";
  unitId: number | null;
};

/**
 * One round of practice: a task, an answer, why it was right or wrong. All
 * areas of "Üben" and the unit tests use it, each with its own tasks.
 */
export const PracticeSession = ({
  items,
  title,
  backHref,
  test,
  seconds,
  children,
}: {
  items: PracticeItem[];
  title: string;
  backHref: string;
  test?: SessionTest;
  /** game against the clock */
  seconds?: number;
  /** shown on the last page, e.g. the text of a dialogue */
  children?: React.ReactNode;
}) => {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [left, setLeft] = useState(seconds ?? 0);
  const shownAt = useRef(0);
  const nextButton = useRef<HTMLButtonElement>(null);
  const saved = useRef(false);

  const item = items[index] as PracticeItem | undefined;
  const over = !item || (!!seconds && left <= 0 && result === null);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);
  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    if (!seconds || over) return;
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [seconds, over]);
  useEffect(() => {
    if (result !== null) nextButton.current?.focus();
  }, [result]);

  const share = answered ? right / answered : 0;
  const won = test?.game === "builder" ? right >= 5 : share >= 0.8;
  useEffect(() => {
    if (!over || answered === 0 || saved.current) return;
    saved.current = true;
    const today = localDateKey();
    (test
      ? finishTest(
          test.game,
          test.unitId,
          test.game === "builder" ? right : share * 100,
          won,
          today
        )
      : finishPractice(today)
    ).catch(() => toast.error(t.errors.generic));
  }, [over, answered, right, share, test, won]);

  const answer = (
    correct: boolean,
    mistake?: { wrong: string; right: string; why?: string }
  ) => {
    if (!item || result !== null) return;
    setResult(correct);
    setAnswered((x) => x + 1);
    if (correct) setRight((x) => x + 1);
    answerPractice(
      item.meta,
      correct,
      Date.now() - shownAt.current,
      localDateKey(),
      mistake
    ).catch(() => toast.error(t.errors.generic));
    const say =
      item.type === "choice"
        ? item.sentence
        : item.type === "error"
          ? item.right
          : undefined;
    if (say) pronounce(say);
  };

  const next = () => {
    stopSpeaking();
    setResult(null);
    setIndex((x) => x + 1);
  };

  if (over)
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 py-12 text-center">
        <span aria-hidden className="text-6xl motion-safe:animate-pop-in">
          {test && !won && test.game !== "builder" ? "🧗" : "🎉"}
        </span>
        <h1 className="text-2xl font-extrabold" role="status">
          {test && test.game !== "builder"
            ? won
              ? p.tests.pass
              : p.tests.fail
            : p.practice.done}
        </h1>
        <p className="text-lg text-muted-foreground">
          {p.practice.result(right, answered)} · {p.practice.xp(right * XP)}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary" size="lg">
            <Link href={backHref}>{p.practice.next}</Link>
          </Button>
          <Button
            size="lg"
            onClick={() => {
              saved.current = false;
              setIndex(0);
              setRight(0);
              setAnswered(0);
              setLeft(seconds ?? 0);
              router.refresh();
            }}
          >
            {p.practice.again}
          </Button>
        </div>
        {children && <div className="w-full text-start">{children}</div>}
      </div>
    );

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl flex-col px-4">
      <header className="flex items-center gap-3 py-3">
        <Link
          href={backHref}
          aria-label={p.practice.quit}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <X className="h-6 w-6" aria-hidden />
        </Link>
        <Progress
          value={
            seconds
              ? (left / seconds) * 100
              : ((index + (result === null ? 0 : 1)) / items.length) * 100
          }
          aria-label={
            seconds
              ? p.practice.timeLeft(left)
              : p.practice.question(index + 1, items.length)
          }
          className="h-3"
        />
        {seconds && (
          <span className="w-12 text-end font-bold tabular-nums">{left}</span>
        )}
      </header>

      <main className="flex flex-1 flex-col justify-center gap-6 py-6">
        <p className="text-sm font-bold text-muted-foreground">{title}</p>
        <Task key={`${index}-${item.id}`} item={item} result={result} onAnswer={answer} />
      </main>

      <footer
        aria-live="polite"
        className={cn(
          "sticky bottom-0 -mx-4 min-h-[6rem] border-t border-border bg-background px-4 py-4",
          result === true && "border-lingo-success bg-lingo-successSoft",
          result === false && "border-lingo-danger bg-lingo-dangerSoft"
        )}
      >
        {result !== null && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-lg font-extrabold",
                  result
                    ? "text-lingo-successForeground"
                    : "text-lingo-dangerForeground"
                )}
              >
                {result ? p.practice.right : p.practice.wrong}
              </p>
              {!result && <Solution item={item} />}
              {item.whyFa && (
                <p dir="rtl" lang="fa" className="mt-1 leading-loose">
                  {item.whyFa}
                </p>
              )}
            </div>
            <Button
              ref={nextButton}
              size="lg"
              variant="primary"
              className="w-full sm:w-auto"
              onClick={next}
            >
              {p.practice.next}
            </Button>
          </div>
        )}
      </footer>
    </div>
  );
};

const Solution = ({ item }: { item: PracticeItem }) => {
  const text =
    item.type === "choice"
      ? (item.sentence ?? item.answer)
      : item.type === "order"
        ? item.parts.join(" ")
        : item.type === "error"
          ? item.right
          : item.text;
  return (
    <p>
      {p.practice.solution}{" "}
      <bdi lang={PERSIAN.test(text) ? "fa" : "en"} className="font-bold">
        {text}
      </bdi>
    </p>
  );
};

type TaskProps<T extends PracticeItem["type"] = PracticeItem["type"]> = {
  item: Extract<PracticeItem, { type: T }>;
  result: boolean | null;
  onAnswer: (
    correct: boolean,
    mistake?: { wrong: string; right: string; why?: string }
  ) => void;
};

const Task = ({ item, ...props }: TaskProps) => {
  if (item.type === "choice") return <ChoiceTask item={item} {...props} />;
  if (item.type === "order") return <OrderTask item={item} {...props} />;
  if (item.type === "dictation") return <DictationTask item={item} {...props} />;
  if (item.type === "error") return <ErrorTask item={item} {...props} />;
  return (
    <SpeakTask
      text={item.text}
      hint={item.hint}
      done={props.result !== null}
      onResult={props.onAnswer}
    />
  );
};

const Heading = ({ children }: { children: React.ReactNode }) => (
  <h1 className="text-xl font-extrabold sm:text-2xl">{children}</h1>
);

const ChoiceTask = ({ item, result, onAnswer }: TaskProps<"choice">) => {
  const [chosen, setChosen] = useState<string>();
  const gap = item.question.includes("___");
  const fa = PERSIAN.test(item.question);
  return (
    <>
      {gap && <Heading>{p.practice.gap}</Heading>}
      <p
        dir={fa ? "rtl" : "ltr"}
        lang={fa ? "fa" : "en"}
        className={cn(
          "text-xl leading-relaxed sm:text-2xl",
          !gap && "font-extrabold"
        )}
      >
        {gap && result !== null
          ? item.question.replace("___", item.answer)
          : item.question.replace("___", "_____")}
      </p>
      <div className="grid gap-3">
        {item.options.map((option) => {
          const isAnswer = option === item.answer;
          return (
            <button
              key={option}
              type="button"
              disabled={result !== null}
              onClick={() => {
                setChosen(option);
                onAnswer(
                  isAnswer,
                  gap && item.sentence
                    ? {
                        wrong: item.question.replace("___", option),
                        right: item.sentence,
                        why: item.whyFa,
                      }
                    : undefined
                );
              }}
              className={cn(
                "min-h-14 rounded-xl border border-b-[3px] border-border bg-card px-4 py-3 text-start text-lg font-semibold transition enabled:hover:border-brand-300 enabled:hover:bg-accent",
                result !== null &&
                  isAnswer &&
                  "border-lingo-success bg-lingo-successSoft text-lingo-successForeground",
                result === false &&
                  option === chosen &&
                  "border-lingo-danger bg-lingo-dangerSoft text-lingo-dangerForeground"
              )}
            >
              <bdi lang={PERSIAN.test(option) ? "fa" : "en"}>{option}</bdi>
              {result !== null && isAnswer && " ✓"}
              {result === false && option === chosen && " ✗"}
            </button>
          );
        })}
      </div>
    </>
  );
};

const tile =
  "min-h-12 rounded-xl border border-b-[3px] border-border bg-card px-4 py-2 text-lg font-semibold enabled:hover:bg-accent";

const OrderTask = ({ item, result, onAnswer }: TaskProps<"order">) => {
  const [picked, setPicked] = useState<number[]>([]);
  const said = picked.map((i) => item.tiles[i]).join(" ");
  const hintFa = !!item.hint && PERSIAN.test(item.hint);
  return (
    <>
      <Heading>{hintFa || !item.hint ? p.practice.order : item.hint}</Heading>
      {hintFa && (
        <p dir="rtl" lang="fa" className="text-xl leading-loose">
          {item.hint}
        </p>
      )}
      <div
        dir="ltr"
        lang="en"
        className="flex min-h-[4.5rem] flex-wrap items-center gap-2 rounded-xl border border-dashed border-input p-3"
      >
        {picked.length === 0 && (
          <span dir="auto" className="text-muted-foreground">
            {p.practice.orderPlace}
          </span>
        )}
        {picked.map((i) => (
          <button
            key={i}
            type="button"
            disabled={result !== null}
            className={tile}
            onClick={() => setPicked((list) => list.filter((x) => x !== i))}
          >
            {item.tiles[i]}
          </button>
        ))}
      </div>
      <div dir="ltr" lang="en" className="flex flex-wrap gap-2">
        {item.tiles.map((text, i) => (
          <button
            key={i}
            type="button"
            disabled={picked.includes(i) || result !== null}
            className={cn(tile, picked.includes(i) && "opacity-25")}
            onClick={() => setPicked((list) => [...list, i])}
          >
            {text}
          </button>
        ))}
      </div>
      {result === null && (
        <Button
          size="lg"
          variant="primary"
          disabled={picked.length !== item.tiles.length}
          onClick={() => {
            const target = item.parts.join(" ");
            const correct = sameSentence(target, said);
            onAnswer(correct);
            if (correct) pronounce(target);
          }}
        >
          {p.practice.check}
        </Button>
      )}
    </>
  );
};

const DictationTask = ({ item, result, onAnswer }: TaskProps<"dictation">) => {
  const [text, setText] = useState("");
  // the sentence is read once at the start of every task
  useEffect(() => {
    const timer = setTimeout(() => pronounce(item.text), 400);
    return () => clearTimeout(timer);
  }, [item.text]);
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim())
          onAnswer(sameSentence(item.text, text), {
            wrong: text.trim(),
            right: item.text,
          });
      }}
    >
      <Heading>{p.practice.dictation}</Heading>
      <ListenButtons text={item.text} />
      <input
        autoFocus
        dir="ltr"
        lang="en"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={300}
        value={text}
        disabled={result !== null}
        onChange={(event) => setText(event.target.value)}
        aria-label={p.practice.write}
        placeholder={p.practice.write}
        className={fieldClass}
      />
      {result === null ? (
        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" variant="primary" disabled={!text.trim()}>
            {p.practice.check}
          </Button>
          <Button type="button" size="lg" variant="ghost" onClick={() => onAnswer(false)}>
            {p.practice.skip}
          </Button>
        </div>
      ) : (
        <>
          <p dir="ltr" lang="en" className="flex flex-wrap gap-x-2 gap-y-1 text-xl">
            {diffWords(item.text, text).map((part, i) =>
              part.state === "extra" ? (
                <del key={i} className="text-lingo-danger">{part.text}</del>
              ) : part.state === "missing" ? (
                <ins key={i} className="font-bold text-lingo-success">{part.text}</ins>
              ) : (
                <span key={i}>{part.text}</span>
              )
            )}
          </p>
          {item.hint && (
            <p dir="rtl" lang="fa" className="text-muted-foreground">
              {item.hint}
            </p>
          )}
        </>
      )}
    </form>
  );
};

const ErrorTask = ({ item, result, onAnswer }: TaskProps<"error">) => {
  const [tapped, setTapped] = useState<number>();
  const spots = mistakeSpots(item.wrong, item.right);
  return (
    <>
      <div>
        <Heading>{p.practice.error}</Heading>
        <p className="mt-1 text-muted-foreground">{p.practice.errorText}</p>
      </div>
      <div dir="ltr" lang="en" className="flex flex-wrap gap-2">
        {item.wrong.split(/\s+/).map((word, i) => (
          <button
            key={i}
            type="button"
            disabled={result !== null}
            className={cn(
              tile,
              result !== null && spots.has(i) && "border-lingo-danger bg-lingo-dangerSoft",
              result === false && tapped === i && "opacity-50"
            )}
            onClick={() => {
              setTapped(i);
              onAnswer(spots.has(i), {
                wrong: item.wrong,
                right: item.right,
                why: item.whyFa,
              });
            }}
          >
            {word}
          </button>
        ))}
      </div>
      {result !== null && (
        <p dir="ltr" lang="en" className="text-xl font-bold text-lingo-success">
          {item.right}
        </p>
      )}
    </>
  );
};

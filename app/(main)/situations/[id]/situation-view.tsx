"use client";

import { useEffect, useRef, useState } from "react";

import { Loader2, Volume2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { answerPractice, finishSituation } from "@/actions/practice";
import { checkAnswer } from "@/actions/tutor";
import {
  useVoice,
  VoiceButton,
  VoiceNote,
  voiceProblem,
} from "@/components/practice/voice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fieldClass } from "@/components/ui/field";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { localDateKey } from "@/lib/daily-date";
import { locale, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import {
  understand,
  type Branch,
  type Situation,
} from "@/lib/practice/situations";
import { sameSentence } from "@/lib/practice/diff";
import { pronounce, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";

type Line = {
  who: "other" | "me";
  en: string;
  fa?: string;
  /** after my line: what else one could say */
  tip?: string;
  /** my line without mistakes, and why */
  better?: string;
  why?: string;
  impolite?: boolean;
};

const since = (time: number) => Date.now() - time;

/** Longest way from a step to the end, for the progress bar. */
const stepsLeft = (situation: Situation, id: string): number => {
  const step = situation.steps[id];
  return step.end
    ? 0
    : 1 + Math.max(...step.branches!.map((b) => stepsLeft(situation, b.next)));
};

export const SituationView = ({ situation }: { situation: Situation }) => {
  const [stepId, setStepId] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [choices, setChoices] = useState<string[] | null>(null);
  const [notThis, setNotThis] = useState<string[]>([]);
  const [unsure, setUnsure] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [counts, setCounts] = useState({ own: 0, helped: 0 });
  const [showFa, setShowFa] = useState(false);
  const voice = useVoice();
  const shownAt = useRef(0);
  const end = useRef<HTMLDivElement>(null);

  const lang = locale.lang;
  const step = stepId ? situation.steps[stepId] : null;
  const done = lines.filter((line) => line.who === "me").length;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length, choices]);
  useEffect(() => () => stopSpeaking(), []);

  const enter = (id: string, before: Line[]) => {
    const next = situation.steps[id];
    setStepId(id);
    setLines([...before, { who: "other", en: next.en, fa: next.fa }]);
    setDraft("");
    setChoices(null);
    setNotThis([]);
    setUnsure(null);
    shownAt.current = Date.now();
    pronounce(next.en);
  };

  const say = async (text: string, helped: boolean, spoken = false) => {
    if (!step || !stepId || !text.trim() || checking) return;
    const understood = understand(step, text);
    if (understood)
      return goOn(text, understood.branch, helped, spoken, {
        impolite: understood.impolite,
      });
    // not in the word list: the AI takes a second look
    setUnsure(null);
    setChecking(true);
    const check = await checkAnswer(situation.id, stepId, text).catch(() => null);
    setChecking(false);
    const branch =
      check && check.branch !== null ? step.branches?.[check.branch] : null;
    if (branch) return goOn(text, branch, helped, spoken, check!);
    setUnsure(
      check ? `${check.why} ${p.situations.notFit}`.trim() : p.situations.unsure
    );
    offerHelp();
  };

  const goOn = (
    text: string,
    branch: Branch,
    helped: boolean,
    spoken: boolean,
    remark: { impolite?: boolean; better?: string; why?: string }
  ) => {
    if (!stepId) return;
    const better =
      remark.better && !sameSentence(remark.better, text)
        ? remark.better
        : undefined;
    const next = {
      own: counts.own + (helped ? 0 : 1),
      helped: counts.helped + (helped ? 1 : 0),
    };
    setCounts(next);
    answerPractice(
      {
        skill: spoken ? "speaking" : "writing",
        kind: "situation-step",
        ref: `${situation.id}/${stepId}`,
        active: !helped,
      },
      !helped,
      since(shownAt.current),
      localDateKey()
    ).catch(() => toast.error(t.errors.generic));
    enter(branch.next, [
      ...lines,
      {
        who: "me",
        en: text.trim(),
        impolite: remark.impolite,
        better,
        why: better && remark.why,
        tip:
          better || branch.say.includes(text.trim()) ? undefined : branch.say[0],
      },
    ]);
    if (situation.steps[branch.next].end)
      finishSituation(situation.id, next.helped, localDateKey()).catch(() =>
        toast.error(t.errors.generic)
      );
  };

  const offerHelp = () => {
    if (!step?.branches || choices) return;
    setChoices(
      [step.branches[0].say[0], ...(step.wrong ?? [])].sort((a, b) =>
        a.localeCompare(b)
      )
    );
  };

  const speak = async () => {
    const result = await voice.start();
    if (!result) return;
    const { heard } = result;
    if (!heard.length) return void toast(voiceProblem(result));
    const text = heard.find((x) => step && understand(step, x)) ?? heard[0];
    setDraft(text);
    await say(text, false, true);
  };

  const header = (
    <PageHeader
      title={`${situation.emoji} ${situation.title[lang]}`}
      back={{ href: "/situations", label: p.situations.all }}
      aside={<Badge>{situation.level}</Badge>}
    />
  );

  if (!step)
    return (
      <Page>
        {header}
        <Card className="space-y-5 sm:p-8">
          <p aria-hidden className="rounded-xl bg-muted py-8 text-center text-5xl tracking-[0.3em]">
            {situation.person}
            {situation.scene}
          </p>
          <p className="text-lg">{situation.intro[lang]}</p>
          <div>
            <h2 className="font-extrabold">🎯 {p.situations.goal}</h2>
            <p>{situation.goal[lang]}</p>
          </div>
          <Button size="lg" variant="primary" onClick={() => enter("start", [])}>
            {p.situations.start}
          </Button>
        </Card>
        <p className="mt-4 text-sm text-muted-foreground">
          {p.situations.checkNote}
        </p>
      </Page>
    );

  return (
    <Page>
      {header}
      <Progress
        value={(done / (done + stepsLeft(situation, stepId!))) * 100}
        aria-label={situation.title[lang]}
        className="mb-6 h-2.5"
      />

      <ol className="mb-6 space-y-4" aria-live="polite">
        {lines.map((line, i) => (
          <li
            key={i}
            className={cn("flex gap-3", line.who === "me" && "flex-row-reverse")}
          >
            <span
              aria-hidden
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted text-2xl"
            >
              {line.who === "me" ? "🙂" : situation.person}
            </span>
            <div className="min-w-0 max-w-[80%]">
              <div
                className={cn(
                  "rounded-2xl px-4 py-3",
                  line.who === "me"
                    ? "bg-lingo-primarySoft"
                    : "border border-border bg-card shadow-card"
                )}
              >
                <p dir="ltr" lang="en" className="text-lg">
                  {line.en}
                </p>
                {line.fa && showFa && (
                  <p dir="rtl" lang="fa" className="mt-1 text-muted-foreground">
                    {line.fa}
                  </p>
                )}
              </div>
              {line.who === "other" ? (
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => pronounce(line.en)}>
                    <Volume2 className="h-4 w-4" aria-hidden /> {p.practice.listen}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={showFa}
                    onClick={() => setShowFa((x) => !x)}
                  >
                    {p.situations.translate}
                  </Button>
                </div>
              ) : (
                <div className="mt-1 px-1 text-sm text-muted-foreground">
                  <p className="font-bold text-lingo-success">
                    ✓ {p.situations.understood}
                  </p>
                  {line.better && (
                    <p>
                      {p.situations.better}{" "}
                      <bdi lang="en" className="font-bold text-foreground">
                        {line.better}
                      </bdi>
                      {line.why && <span dir="auto"> {line.why}</span>}
                    </p>
                  )}
                  {line.impolite && <p>{p.situations.polite}</p>}
                  {line.tip && (
                    <p>
                      {p.situations.alsoSay} <bdi lang="en">{line.tip}</bdi>
                    </p>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {step.end ? (
        <Card className="space-y-4 border-lingo-success bg-lingo-successSoft text-center">
          <p aria-hidden className="text-5xl">🎉</p>
          <h2 className="text-2xl font-extrabold">{p.situations.wonTitle}</h2>
          <p>{p.situations.evaluation(counts.own, counts.own + counts.helped)}</p>
          <p>
            {p.situations.newWords}{" "}
            <bdi lang="en" className="font-bold">
              {situation.words.join(", ")}
            </bdi>
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="primary">
              <Link href="/situations">{p.situations.all}</Link>
            </Button>
            <Button
              onClick={() => {
                setCounts({ own: 0, helped: 0 });
                enter("start", []);
              }}
            >
              {p.practice.again}
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="space-y-4">
          <p>
            <span className="font-extrabold">{p.situations.task}:</span>{" "}
            {step.task?.[lang]}
          </p>
          {unsure && (
            <p role="alert" dir="auto">
              {unsure}
            </p>
          )}
          <form
            className="flex flex-wrap gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void say(draft, false);
            }}
          >
            <input
              dir="ltr"
              lang="en"
              autoComplete="off"
              maxLength={200}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label={p.situations.input}
              placeholder={p.situations.input}
              className={cn(fieldClass, "min-w-0 flex-1 basis-60")}
            />
            {voice.mode !== "record" && (
              <VoiceButton voice={voice} disabled={checking} onStart={speak} />
            )}
            <Button
              type="submit"
              variant="primary"
              disabled={!draft.trim() || checking || voice.phase !== "idle"}
            >
              {checking && (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              )}
              {checking ? p.situations.checking : p.situations.send}
            </Button>
          </form>
          {voice.mode !== "record" && <VoiceNote voice={voice} />}
          {choices ? (
            <ul className="grid gap-2" dir="ltr" lang="en">
              {choices.map((choice) => {
                const wrong = step.wrong?.includes(choice);
                return (
                  <li key={choice}>
                    <Button
                      className="h-auto min-h-12 w-full justify-start whitespace-normal text-start"
                      disabled={notThis.includes(choice)}
                      onClick={() =>
                        wrong
                          ? setNotThis((list) => [...list, choice])
                          : void say(choice, true)
                      }
                    >
                      {choice}
                    </Button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Button variant="ghost" onClick={offerHelp}>
              💡 {p.situations.help}
            </Button>
          )}
          {notThis.length > 0 && <p role="alert">{p.situations.notThis}</p>}
        </Card>
      )}
      <div ref={end} />
    </Page>
  );
};

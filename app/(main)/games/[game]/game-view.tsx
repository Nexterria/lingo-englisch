"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Heart, Volume2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { finishGame } from "@/actions/games";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { normalizeAnswer } from "@/lib/answer";
import { localDateKey } from "@/lib/daily-date";
import {
  BLITZ_SECONDS,
  BOSS_HEARTS,
  BOSS_HP,
  DUEL_TARGET,
  type Game,
  type GameQuestion,
} from "@/lib/games";
import { formatNumber, t } from "@/lib/i18n";
import { useSkipListening } from "@/lib/listening-preference";
import { playAudio, pronounce, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";

type Props = {
  game: Game;
  topic: string;
  topicName: string;
  questions: GameQuestion[];
};
type Answer = { wordId: number; correct: boolean };
type Phase = "ready" | "play" | "over";

const EMOJI = { blitz: "⚡", duel: "🎧", boss: "🐉" } as const;
/** how long the computer needs in the duel, a bit different every time */
const rivalTime = () => 4000 + Math.random() * 3000;

export const GameView = ({ game, topic, topicName, questions }: Props) => {
  const router = useRouter();
  const skipListening = useSkipListening();
  const [phase, setPhase] = useState<Phase>("ready");
  const [queue, setQueue] = useState(questions);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [seconds, setSeconds] = useState(BLITZ_SECONDS);
  const [rival, setRival] = useState(0);
  const [xp, setXp] = useState<number | null>(null);
  const saved = useRef(false);

  const question = queue[index % queue.length];
  const right = answers.filter((a) => a.correct).length;
  const wrong = answers.length - right;
  const hp = Math.max(BOSS_HP - right, 0);
  const hearts = Math.max(BOSS_HEARTS - wrong, 0);
  const won =
    game === "blitz" ? right >= 15 : game === "duel" ? right >= DUEL_TARGET : hp === 0;
  const title =
    game === "blitz" ? t.games.blitz : game === "duel" ? t.games.duel : t.games.boss;

  /* ---------- answering ---------- */
  const answer = useCallback(
    (value: string | null) => {
      if (phase !== "play" || picked !== null) return;
      const correct =
        value !== null &&
        normalizeAnswer(value) === normalizeAnswer(question.answer);
      setPicked(value ?? "");
      setAnswers((prev) => [...prev, { wordId: question.wordId, correct }]);
      if (game === "duel" && !correct) setRival((prev) => prev + 1);
      // the boss asks a missed word again
      if (game === "boss" && !correct) setQueue((prev) => [...prev, question]);
      if (game !== "duel") playAudio(correct ? "/correct.wav" : "/incorrect.wav");
    },
    [game, phase, picked, question]
  );

  // show the solution for a moment, then go on
  useEffect(() => {
    if (picked === null || phase !== "play") return;
    const correct = answers.at(-1)?.correct;
    const over =
      game === "duel"
        ? right >= DUEL_TARGET || rival >= DUEL_TARGET
        : game === "boss" && (hp === 0 || hearts === 0);
    const timer = setTimeout(
      () => {
        if (over) return setPhase("over");
        setPicked(null);
        setTyped("");
        setIndex((prev) => prev + 1);
      },
      game === "blitz" ? (correct ? 250 : 1000) : correct ? 700 : 1900
    );
    return () => clearTimeout(timer);
  }, [picked, phase, answers, game, right, rival, hp, hearts]);

  // blitz: the clock
  useEffect(() => {
    if (game !== "blitz" || phase !== "play") return;
    const end = Date.now() + BLITZ_SECONDS * 1000;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) setPhase("over");
    }, 200);
    return () => clearInterval(timer);
  }, [game, phase]);

  // duel: play the word and let the computer think
  const latest = useRef(answer);
  useEffect(() => {
    latest.current = answer;
  }, [answer]);
  useEffect(() => {
    if (game !== "duel" || phase !== "play") return;
    if (!skipListening) pronounce(question.english, question.audioUrl);
    const timer = setTimeout(() => latest.current(null), rivalTime());
    return () => clearTimeout(timer);
  }, [game, phase, index, question.english, question.audioUrl, skipListening]);

  useEffect(() => () => stopSpeaking(), []);

  // save once at the end
  useEffect(() => {
    if (phase !== "over" || saved.current) return;
    saved.current = true;
    finishGame(game, topic, answers, won, localDateKey())
      .then((result) => setXp(result.xp))
      .catch(() => toast.error(t.errors.generic));
  }, [phase, game, topic, answers, won]);

  const again = () => {
    // new questions from the server, with the answers of this round in mind
    window.location.reload();
  };
  const leave = (href: string) => {
    router.push(href);
    router.refresh();
  };

  if (phase === "ready")
    return (
      <div className="mx-auto max-w-md px-6 pt-8 text-center">
        <p aria-hidden className="text-7xl">
          {EMOJI[game]}
        </p>
        <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
        {topicName && <p className="text-xl font-bold">{topicName}</p>}
        <p className="mb-8 mt-2 text-muted-foreground">
          {game === "blitz"
            ? t.games.blitzText
            : game === "duel"
              ? t.games.duelText
              : t.games.bossText}
        </p>
        <Button
          size="lg"
          variant="primary"
          className="w-full"
          onClick={() => setPhase("play")}
        >
          {t.games.start}
        </Button>
        <Link
          href="/games"
          className="mt-4 inline-block font-bold text-brand-700 hover:underline"
        >
          {t.games.back}
        </Link>
      </div>
    );

  if (phase === "over") {
    const missed = [
      ...new Map(
        answers
          .filter((a) => !a.correct)
          .map((a) => [a.wordId, questions.find((q) => q.wordId === a.wordId)!])
      ).values(),
    ];
    return (
      <div className="mx-auto max-w-md px-6 pb-10 pt-8 text-center">
        <p aria-hidden className="text-7xl motion-safe:animate-pop-in">
          {won ? "🏆" : EMOJI[game]}
        </p>
        <h1 className="mt-4 text-3xl font-extrabold">
          {game === "blitz"
            ? t.games.timeUp
            : won
              ? t.games.won
              : game === "boss"
                ? t.games.bossLost
                : t.games.lost}
        </h1>
        <p className="mt-1 text-lg font-bold">
          {t.games.result(formatNumber(right), xp === null ? "…" : formatNumber(xp))}
        </p>
        {missed.length > 0 && (
          <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-start">
            <p className="mb-2 text-sm font-bold">{t.games.practise}</p>
            <ul className="space-y-1">
              {missed.map((q) => (
                <li key={q.wordId} className="flex justify-between gap-4">
                  <bdi lang="en" className="font-bold">
                    {q.english}
                  </bdi>
                  <bdi lang="fa">{q.meaning}</bdi>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 grid gap-3">
          <Button
            size="lg"
            variant="primary"
            disabled={xp === null}
            onClick={again}
          >
            {t.games.again}
          </Button>
          <Button size="lg" onClick={() => leave("/learn")}>
            {t.lesson.continue}
          </Button>
        </div>
      </div>
    );
  }

  const listen = question.kind === "listen" && !skipListening;
  const asksEnglish = question.kind === "meaning" || question.kind === "listen";
  const prompt = asksEnglish ? question.english : question.meaning;
  const lastCorrect = answers.at(-1)?.correct;

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 pt-4">
      <h1 className="sr-only">{title}</h1>

      {game === "blitz" && (
        <div className="flex items-center gap-4 font-extrabold tabular-nums">
          <span
            className={cn("w-12 text-2xl", seconds <= 10 && "text-lingo-danger")}
            aria-label={t.games.time}
          >
            {formatNumber(seconds)}
          </span>
          <Progress
            value={(seconds / BLITZ_SECONDS) * 100}
            aria-label={t.games.time}
          />
          <span className="w-12 text-end text-2xl" aria-label={t.games.points}>
            {formatNumber(right)}
          </span>
        </div>
      )}
      {game === "duel" && (
        <div className="space-y-2">
          {[
            { name: t.games.you, value: right, color: undefined },
            { name: t.games.computer, value: rival, color: "bg-lingo-danger" },
          ].map((side) => (
            <div key={side.name} className="flex items-center gap-3 font-bold">
              <span className="w-24 text-sm">{side.name}</span>
              <Progress
                value={(side.value / DUEL_TARGET) * 100}
                aria-label={side.name}
                indicatorClassName={side.color}
              />
              <span className="w-6 text-end tabular-nums">
                {formatNumber(side.value)}
              </span>
            </div>
          ))}
        </div>
      )}
      {game === "boss" && (
        <div className="text-center">
          <p
            key={answers.length}
            aria-hidden
            className={cn(
              "text-7xl",
              lastCorrect && picked !== null && "motion-safe:animate-pop-in"
            )}
          >
            🐉
          </p>
          <p className="mb-2 font-bold">{topicName}</p>
          <Progress
            value={(hp / BOSS_HP) * 100}
            aria-label={topicName ?? undefined}
            indicatorClassName="bg-lingo-danger"
          />
          <p className="mt-3 flex justify-center gap-1" aria-label={`${t.progress.hearts}: ${hearts}`}>
            {Array.from({ length: BOSS_HEARTS }, (_, i) => (
              <Heart
                key={i}
                aria-hidden
                className={cn(
                  "h-6 w-6",
                  i < hearts
                    ? "fill-lingo-danger text-lingo-danger"
                    : "text-muted-foreground/40"
                )}
              />
            ))}
          </p>
        </div>
      )}

      <div className="flex min-h-[130px] flex-col items-center justify-center py-5 text-center">
        {listen ? (
          <>
            <button
              type="button"
              onClick={() => pronounce(question.english, question.audioUrl)}
              aria-label={t.games.hear}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-500 text-white transition active:scale-95"
            >
              <Volume2 className="h-9 w-9" />
            </button>
            <p lang="en" className="mt-2 h-7 text-lg font-bold">
              {picked !== null && question.english}
            </p>
          </>
        ) : (
          <>
            <p
              className="text-3xl font-extrabold"
              lang={asksEnglish ? "en" : "fa"}
              dir={asksEnglish ? "ltr" : "rtl"}
            >
              {prompt}
            </p>
            {question.kind === "type" && (
              <p className="text-sm text-muted-foreground">{t.games.typeWord}</p>
            )}
          </>
        )}
      </div>

      {question.kind === "type" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (typed.trim()) answer(typed);
          }}
          className="space-y-3"
        >
          <input
            key={index}
            autoFocus
            dir="ltr"
            lang="en"
            value={typed}
            readOnly={picked !== null}
            onChange={(event) => setTyped(event.target.value)}
            aria-label={t.games.typeWord}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className={cn(
              "w-full rounded-2xl border border-border bg-card px-4 py-3 text-center text-xl font-bold outline-none focus:border-brand-500",
              picked === null
                ? "border-input"
                : lastCorrect
                  ? "border-lingo-success bg-lingo-successSoft"
                  : "border-lingo-danger bg-lingo-dangerSoft"
            )}
          />
          {picked !== null && !lastCorrect && (
            <p lang="en" className="text-center text-xl font-extrabold">
              {question.answer}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            variant="primary"
            className="w-full"
            disabled={!typed.trim() || picked !== null}
          >
            {t.games.check}
          </Button>
        </form>
      ) : (
        <div className="grid gap-2.5">
          {question.options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={picked !== null}
              onClick={() => answer(option)}
              dir={asksEnglish ? "rtl" : "ltr"}
              lang={asksEnglish ? "fa" : "en"}
              className={cn(
                "min-h-14 rounded-2xl border-2 border-b-4 px-4 py-2 text-center text-lg font-bold transition-colors active:border-b-2",
                picked !== null && option === question.answer
                  ? "border-lingo-success bg-lingo-successSoft"
                  : picked === option
                    ? "border-lingo-danger bg-lingo-dangerSoft"
                    : "border-border bg-card hover:border-brand-400"
              )}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

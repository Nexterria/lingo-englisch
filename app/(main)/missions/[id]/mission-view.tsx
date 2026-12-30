"use client";

import { useEffect, useRef, useState } from "react";

import { Check, RotateCcw, SendHorizontal, Volume2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { sayInMission, startMission, type MissionRun } from "@/actions/missions";
import { Button } from "@/components/ui/button";
import { localDateKey } from "@/lib/daily-date";
import { formatNumber, t } from "@/lib/i18n";
import { MISSION_XP } from "@/lib/missions";
import { speakEnglish, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";

type Props = {
  initialRun: MissionRun | null;
  mission: {
    id: string;
    emoji: string;
    title: string;
    scene: string;
    goals: string[];
    phrases: string[];
    opening: string;
  };
};

export const MissionView = ({ initialRun, mission }: Props) => {
  const router = useRouter();
  const [run, setRun] = useState(initialRun);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState<Set<number>>(() => new Set());
  const end = useRef<HTMLDivElement>(null);

  const messages = run?.messages ?? [
    { role: "ai" as const, text: mission.opening },
  ];
  const waiting = messages.at(-1)?.role === "me";

  useEffect(() => {
    if (messages.length > 1)
      end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, sending, run?.won]);
  useEffect(() => () => stopSpeaking(), []);

  const say = async (text: string | null) => {
    if (sending) return;
    setSending(true);
    setFailed(false);
    try {
      const current = run ?? (await startMission(mission.id));
      if (text)
        setRun({
          ...current,
          messages: [...current.messages, { role: "me", text }],
        });
      const result = await sayInMission(current.id, text, localDateKey());
      if (result.run) setRun(result.run);
      if (result.error) {
        setFailed(true);
        if (!result.run && text) setDraft(text);
      } else {
        const reply = result.run?.messages.at(-1);
        if (reply?.role === "ai") speakEnglish(reply.text);
        if (result.run?.won) router.refresh();
      }
    } catch {
      setFailed(true);
      toast.error(t.errors.generic);
    } finally {
      setSending(false);
    }
  };

  const onSend = () => {
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    void say(text);
  };

  const restart = async () => {
    setSending(true);
    setFailed(false);
    try {
      setRun(await startMission(mission.id));
      setShown(new Set());
    } catch {
      toast.error(t.errors.generic);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-8">
      <Link
        href="/missions"
        className="text-sm font-bold text-brand-700 hover:underline"
      >
        {t.missions.back}
      </Link>
      <header className="mt-2 flex items-center gap-4">
        <span aria-hidden className="text-5xl leading-none">
          {mission.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight">{mission.title}</h1>
          <p className="text-muted-foreground">{mission.scene}</p>
        </div>
        {run && run.messages.length > 1 && !run.won && (
          <button
            type="button"
            onClick={restart}
            disabled={sending}
            aria-label={t.missions.again}
            title={t.missions.again}
            className="rounded-xl p-2 text-muted-foreground hover:bg-accent disabled:opacity-50"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        )}
      </header>

      {/* stays in view: the goals are what the game is about */}
      <section
        aria-label={t.missions.goals}
        className="sticky top-[50px] z-10 -mx-4 bg-background px-4 py-3"
      >
        <ul className="grid gap-1.5 sm:grid-cols-3">
          {mission.goals.map((goal, i) => {
            const done = run?.goalsDone.includes(i);
            return (
              <li
                key={goal}
                className={cn(
                  "flex items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-sm font-bold leading-snug transition-colors",
                  done
                    ? "border-lingo-success bg-lingo-successSoft text-lingo-successForeground"
                    : "border-border bg-card"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                    done
                      ? "border-lingo-primary bg-lingo-primary text-white motion-safe:animate-pop-in"
                      : "border-muted-foreground/40"
                  )}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </span>
                {goal}
              </li>
            );
          })}
        </ul>
      </section>

      <ol className="space-y-3 py-3" dir="ltr" aria-live="polite">
        {messages.map((m, i) => (
          <li
            key={i}
            className={cn("flex", m.role === "me" ? "justify-end" : "justify-start")}
          >
            <div className="max-w-[85%] space-y-1.5">
              <div
                className={cn(
                  "rounded-2xl px-4 py-2.5",
                  m.role === "me"
                    ? "bg-brand-100 text-foreground"
                    : "border-2 border-border bg-card"
                )}
              >
                <p lang="en">{m.text}</p>
                {m.role === "ai" && (
                  <div className="mt-1 flex items-center gap-3 text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => speakEnglish(m.text)}
                      aria-label={t.lesson.listen}
                      className="rounded p-1 hover:text-foreground"
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                    {m.hint && (
                      <button
                        type="button"
                        aria-expanded={shown.has(i)}
                        onClick={() =>
                          setShown((prev) => {
                            const next = new Set(prev);
                            if (!next.delete(i)) next.add(i);
                            return next;
                          })
                        }
                        className="text-xs font-bold underline-offset-4 hover:underline"
                      >
                        {t.missions.translate}
                      </button>
                    )}
                  </div>
                )}
                {m.hint && shown.has(i) && (
                  <p dir="auto" className="text-sm text-muted-foreground">
                    {m.hint}
                  </p>
                )}
              </div>
              {m.fix && (
                <div className="rounded-2xl border-2 border-lingo-gold/60 bg-lingo-goldSoft px-4 py-2 text-sm">
                  <p className="font-bold" dir="auto">
                    {t.missions.better}: <bdi lang="en">{m.fix.right}</bdi>
                  </p>
                  {m.fix.why && <p dir="auto">{m.fix.why}</p>}
                  <p dir="auto" className="text-xs text-muted-foreground">
                    {t.missions.saved}
                  </p>
                </div>
              )}
            </div>
          </li>
        ))}
        {sending && (
          <li className="text-sm text-muted-foreground motion-safe:animate-pulse">
            {t.missions.thinking}
          </li>
        )}
      </ol>

      {failed && !sending && (
        <div
          role="alert"
          className="mb-3 rounded-2xl border-2 border-lingo-danger/50 bg-lingo-dangerSoft p-3"
        >
          <p>{t.missions.failed}</p>
        </div>
      )}
      {waiting && !sending && (
        <Button variant="secondary" className="mb-3 w-full" onClick={() => say(null)}>
          {t.chat.retry}
        </Button>
      )}

      {run?.won ? (
        <section className="rounded-3xl border-2 border-lingo-success bg-lingo-successSoft p-6 text-center motion-safe:animate-pop-in">
          <p aria-hidden className="text-5xl">
            🏆
          </p>
          <h2 className="mt-2 text-2xl font-extrabold">{t.missions.wonTitle}</h2>
          <p className="mb-4">{t.missions.wonText(formatNumber(MISSION_XP))}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="primary" size="lg">
              <Link href="/learn">{t.lesson.continue}</Link>
            </Button>
            <Button variant="default" size="lg" onClick={restart}>
              {t.missions.again}
            </Button>
          </div>
        </section>
      ) : (
        <>
          {messages.length < 6 && (
            <div className="mb-3">
              <p className="mb-1 text-xs font-bold text-muted-foreground">
                {t.missions.phrases}
              </p>
              <div className="flex flex-wrap gap-2" dir="ltr">
                {mission.phrases.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    lang="en"
                    onClick={() => setDraft(phrase.replace(/\s*…\??.*$/, " "))}
                    className="rounded-full border-2 border-border bg-card px-3 py-1 text-sm font-semibold hover:border-brand-400"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          )}
          <form
            dir="ltr"
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onSend();
            }}
          >
            <input
              lang="en"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={300}
              placeholder={t.missions.input}
              aria-label={t.missions.input}
              autoComplete="off"
              autoCapitalize="sentences"
              className="min-w-0 flex-1 rounded-2xl border-2 border-input bg-card px-4 py-2.5 outline-none focus:border-brand-500"
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={!draft.trim() || sending}
              aria-label={t.chat.send}
            >
              <SendHorizontal className="h-5 w-5" />
            </Button>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">
            {t.missions.privacy}
          </p>
        </>
      )}
      <div ref={end} />
    </div>
  );
};

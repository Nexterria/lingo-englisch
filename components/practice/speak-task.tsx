"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Verdict } from "@/lib/ai/judge";
import { p } from "@/lib/i18n/practice";
import { diffWords, sameSentence } from "@/lib/practice/diff";
import { pronounce } from "@/lib/speech";
import { cn } from "@/lib/utils";

import { ListenButtons } from "./session";
import {
  useVoice,
  VoiceButton,
  VoiceNote,
  voiceProblem,
  type VoiceResult,
} from "./voice";

/** Most of the words understood is enough: recognition is not perfect. */
const ENOUGH = 0.8;
const understoodShare = (target: string, heard: string) => {
  const parts = diffWords(target, heard).filter((x) => x.state !== "extra");
  return parts.filter((x) => x.state === "ok").length / Math.max(parts.length, 1);
};

const LOOK: Record<Verdict["rating"], string> = {
  good: "border-lingo-success bg-lingo-successSoft",
  almost: "border-lingo-gold bg-lingo-goldSoft",
  again: "border-border bg-card",
};

/**
 * Listen, repeat, compare. The AI says what it understood and gives a tip;
 * without it the browser compares the words or the learner decides.
 */
export const SpeakTask = ({
  text,
  hint,
  done,
  onResult,
}: {
  text: string;
  hint?: string;
  done: boolean;
  onResult: (good: boolean) => void;
}) => {
  const voice = useVoice();
  const [result, setResult] = useState<VoiceResult | null>(null);
  const [recording, setRecording] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => pronounce(text), 400);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(
    () => () => {
      if (recording) URL.revokeObjectURL(recording);
    },
    [recording]
  );

  const speak = async () => {
    setResult(null);
    const answer = await voice.start(text);
    if (!answer) return;
    const heard = [...answer.heard].sort(
      (a, b) => understoodShare(text, b) - understoodShare(text, a)
    );
    setResult({ ...answer, heard });
    setRecording(answer.recording ? URL.createObjectURL(answer.recording) : null);
    const best = heard[0];
    if (!best) return;
    const good = answer.verdict
      ? answer.verdict.rating === "good"
      : sameSentence(text, best) || understoodShare(text, best) >= ENOUGH;
    if (good) onResult(true);
  };

  const heard = result?.heard[0];
  const verdict = result?.verdict;
  // the learner decides only when nothing else can, or disagrees
  const ownChoice =
    !done && (result !== null || (voice.mode && !["ai", "browser"].includes(voice.mode)));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-extrabold sm:text-2xl">{p.practice.speak}</h1>
      <p dir="ltr" lang="en" className="text-2xl font-bold leading-relaxed">
        {text}
      </p>
      {hint && (
        <p dir="rtl" lang="fa" className="text-muted-foreground">
          {hint}
        </p>
      )}
      <ListenButtons text={text} />

      {!done && (
        <VoiceButton voice={voice} size="lg" variant="primary" onStart={speak} />
      )}

      {result && (
        <div role="status" className="space-y-3">
          {verdict && (
            <div className={cn("rounded-2xl border p-4", LOOK[verdict.rating])}>
              <p className="text-lg font-extrabold">
                {p.speaking.ratings[verdict.rating]}
              </p>
              {verdict.tip && <p dir="auto">{verdict.tip}</p>}
            </div>
          )}
          {heard ? (
            <div>
              <p className="text-sm text-muted-foreground">{p.speaking.heard}</p>
              <p dir="ltr" lang="en" className="flex flex-wrap gap-x-2 text-xl">
                {diffWords(text, heard).map((part, i) => (
                  <span
                    key={i}
                    className={
                      part.state === "ok"
                        ? "text-lingo-success"
                        : part.state === "extra"
                          ? "text-lingo-danger line-through"
                          : "text-muted-foreground underline decoration-dotted"
                    }
                  >
                    {part.text}
                  </span>
                ))}
              </p>
            </div>
          ) : (
            (result.problem || voice.mode !== "record") && (
              <p>{voiceProblem(result)}</p>
            )
          )}
        </div>
      )}
      {recording && (
        <div>
          <p className="mb-1 text-sm text-muted-foreground">{p.speaking.own}</p>
          <audio controls src={recording} className="w-full" />
        </div>
      )}

      {ownChoice && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <p className="font-bold">{verdict ? p.speaking.next : p.speaking.self}</p>
          <p className="text-sm text-muted-foreground">
            {verdict ? p.speaking.nextText : p.speaking.selfText}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={() => onResult(true)}>
              👍 {p.speaking.good}
            </Button>
            <Button type="button" onClick={() => onResult(false)}>
              🔁 {p.speaking.practise}
            </Button>
          </div>
        </div>
      )}
      <VoiceNote voice={voice} />
    </div>
  );
};

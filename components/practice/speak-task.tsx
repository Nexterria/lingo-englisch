"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Mic, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { p } from "@/lib/i18n/practice";
import { diffWords, sameSentence } from "@/lib/practice/diff";
import { recognise, speechSupport, type SpeechSupport } from "@/lib/recognition";
import { pronounce, stopSpeaking } from "@/lib/speech";

import { ListenButtons } from "./session";

const never = () => () => {};
export const useSpeechSupport = () =>
  useSyncExternalStore<SpeechSupport | null>(never, speechSupport, () => null);

/** Most of the words understood is enough: recognition is not perfect. */
const ENOUGH = 0.8;
const understoodShare = (target: string, heard: string) => {
  const parts = diffWords(target, heard).filter((x) => x.state !== "extra");
  return parts.filter((x) => x.state === "ok").length / Math.max(parts.length, 1);
};

/**
 * Listen, repeat, compare. With speech recognition the app says what was
 * understood; without it the learner compares and decides.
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
  const support = useSpeechSupport();
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [recording, setRecording] = useState<string | null>(null);
  const stop = useRef<() => void>(() => {});

  useEffect(() => {
    const timer = setTimeout(() => pronounce(text), 400);
    return () => {
      clearTimeout(timer);
      stop.current();
    };
  }, [text]);
  useEffect(
    () => () => {
      if (recording) URL.revokeObjectURL(recording);
    },
    [recording]
  );

  const listen = async () => {
    stopSpeaking();
    setHeard(null);
    setListening(true);
    const run = recognise();
    stop.current = run.stop;
    const answer = await run.result;
    setListening(false);
    if (answer.blocked) return setBlocked(true);
    const best = answer.heard.sort(
      (a, b) => understoodShare(text, b) - understoodShare(text, a)
    )[0];
    setHeard(best ?? "");
    if (best && (sameSentence(text, best) || understoodShare(text, best) >= ENOUGH))
      onResult(true);
  };

  const record = async () => {
    stopSpeaking();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setListening(false);
        setRecording(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })));
      };
      stop.current = () => recorder.state === "recording" && recorder.stop();
      recorder.start();
      setListening(true);
    } catch {
      setBlocked(true);
    }
  };

  const recogniseNow = support === "recognise" && !blocked;
  const recordNow = support === "record" && !blocked;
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

      {!done && (recogniseNow || recordNow) && (
        <Button
          type="button"
          size="lg"
          variant={listening ? "danger" : "primary"}
          onClick={
            listening
              ? () => stop.current()
              : recogniseNow
                ? listen
                : record
          }
        >
          {listening ? (
            <Square className="h-5 w-5" aria-hidden />
          ) : (
            <Mic className="h-5 w-5" aria-hidden />
          )}
          {listening
            ? recogniseNow
              ? p.speaking.listening
              : p.speaking.stop
            : recogniseNow
              ? p.speaking.speak
              : p.speaking.record}
        </Button>
      )}

      {heard !== null && (
        <div role="status">
          {heard ? (
            <>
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
            </>
          ) : (
            <p>{p.speaking.nothing}</p>
          )}
        </div>
      )}
      {recording && (
        <div>
          <p className="mb-1 text-sm text-muted-foreground">{p.speaking.own}</p>
          <audio controls src={recording} className="w-full" />
        </div>
      )}

      {/* the learner decides: without recognition, or when it fails */}
      {!done && support && (!recogniseNow || heard !== null) && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <p className="font-bold">{p.speaking.self}</p>
          <p className="text-sm text-muted-foreground">{p.speaking.selfText}</p>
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
      {support && (
        <p className="text-sm text-muted-foreground">
          {recogniseNow
            ? `${p.speaking.honest} ${p.speaking.cloud}`
            : blocked
              ? p.speaking.blocked
              : support === "insecure"
                ? p.speaking.insecure
                : p.speaking.unsupported}
        </p>
      )}
    </div>
  );
};

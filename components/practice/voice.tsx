"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Loader2, Mic, Square } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button";
import type { Verdict } from "@/lib/ai/judge";
import { p } from "@/lib/i18n/practice";
import { recognise, speechSupport } from "@/lib/recognition";
import { canRecord, startRecording } from "@/lib/recorder";
import { stopSpeaking } from "@/lib/speech";

/**
 * ai: record, the server understands it. browser: the browser understands it.
 * record: only listen to oneself. insecure: needs the https address.
 */
export type VoiceMode = "ai" | "browser" | "record" | "insecure" | "none";
export type VoiceResult = {
  heard: string[];
  verdict?: Verdict | null;
  recording?: Blob;
  problem?: "blocked" | "limit" | "failed";
};
type Config = { ai: boolean; https: string | null };

let config: Promise<Config> | undefined;
const loadConfig = () =>
  (config ??= fetch("/api/speech")
    .then((r) => (r.ok ? (r.json() as Promise<Config>) : Promise.reject()))
    .catch(() => {
      config = undefined; // ask again next time
      return { ai: false, https: null };
    }));

const modeOf = (ai: boolean): VoiceMode => {
  const support = speechSupport();
  if (support === "insecure") return "insecure";
  if (ai && canRecord()) return "ai";
  if (support === "recognise") return "browser";
  return support;
};

/** One microphone for speaking practice, situations and the chat. */
export const useVoice = () => {
  const [mode, setMode] = useState<VoiceMode | null>(null);
  const [https, setHttps] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "listening" | "thinking">("idle");
  const stopNow = useRef<() => void>(() => {});
  const gone = useRef(false);

  useEffect(() => {
    gone.current = false;
    void loadConfig().then((c) => {
      if (gone.current) return;
      setMode(modeOf(c.ai));
      setHttps(c.https && c.https + window.location.pathname + window.location.search);
    });
    return () => {
      gone.current = true;
      stopNow.current();
    };
  }, []);

  const start = useCallback(
    async (target?: string): Promise<VoiceResult | null> => {
      stopSpeaking();
      setPhase("listening");
      try {
        if (mode === "browser") {
          const run = recognise();
          stopNow.current = run.stop;
          const { heard, blocked } = await run.result;
          return gone.current
            ? null
            : { heard, problem: blocked ? "blocked" : undefined };
        }
        const run = startRecording();
        stopNow.current = run.stop;
        const recording = await run.result;
        if (gone.current) return null;
        if (!recording) return { heard: [], problem: "blocked" };
        if (mode !== "ai") return { heard: [], recording };
        setPhase("thinking");
        const form = new FormData();
        form.set("audio", recording);
        if (target) form.set("target", target);
        const response = await fetch("/api/speech", { method: "POST", body: form });
        const data = (await response.json()) as {
          heard?: string;
          verdict?: Verdict | null;
          error?: string;
        };
        if (gone.current) return null;
        if (!response.ok)
          return {
            heard: [],
            recording,
            problem: data.error === "limit" ? "limit" : "failed",
          };
        return {
          heard: data.heard ? [data.heard] : [],
          verdict: data.verdict,
          recording,
        };
      } catch {
        return gone.current ? null : { heard: [], problem: "failed" };
      } finally {
        if (!gone.current) setPhase("idle");
      }
    },
    [mode]
  );
  const stop = useCallback(() => stopNow.current(), []);
  return { mode, https, phase, start, stop };
};

export const voiceProblem = (result: VoiceResult) =>
  result.problem ? p.speaking.problems[result.problem] : p.speaking.nothing;

/** Always there, so nobody searches for it. Without https it leads there. */
export const VoiceButton = ({
  voice,
  onStart,
  compact,
  disabled,
  ...props
}: {
  voice: ReturnType<typeof useVoice>;
  onStart: () => void;
  compact?: boolean;
} & Omit<ButtonProps, "onClick" | "asChild">) => {
  const { mode, phase, https } = voice;
  if (!mode || mode === "none" || (mode === "insecure" && !https)) return null;
  if (mode === "insecure")
    return (
      <Button asChild {...props}>
        <a href={https!} aria-label={p.speaking.turnOn}>
          <Mic className="h-5 w-5 shrink-0" aria-hidden />
          {!compact && p.speaking.turnOn}
        </a>
      </Button>
    );
  const label =
    phase === "listening"
      ? mode === "browser"
        ? p.speaking.listening
        : p.speaking.stop
      : phase === "thinking"
        ? p.speaking.thinking
        : p.speaking.speak;
  return (
    <Button
      type="button"
      {...props}
      variant={phase === "listening" ? "danger" : props.variant}
      disabled={disabled || phase === "thinking"}
      aria-label={label}
      onClick={phase === "listening" ? voice.stop : onStart}
    >
      {phase === "listening" ? (
        <Square className="h-5 w-5 shrink-0 motion-safe:animate-pulse" aria-hidden />
      ) : phase === "thinking" ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden />
      ) : (
        <Mic className="h-5 w-5 shrink-0" aria-hidden />
      )}
      {!compact && label}
    </Button>
  );
};

/** One line under the button: what happens with the voice. */
export const VoiceNote = ({ voice }: { voice: ReturnType<typeof useVoice> }) => {
  if (!voice.mode) return null;
  const text = {
    ai: `${p.speaking.honest} ${p.speaking.aiNote}`,
    browser: `${p.speaking.honest} ${p.speaking.cloud}`,
    record: p.speaking.unsupported,
    none: p.speaking.unsupported,
    insecure: voice.https ? p.speaking.turnOnText : p.speaking.insecure,
  }[voice.mode];
  return <p className="text-sm text-muted-foreground">{text}</p>;
};

"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import { Mic, RotateCcw, SendHorizontal, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";

import {
  clearChat,
  getChat,
  retryChatMessage,
  sendChatMessage,
  type ChatState,
} from "@/actions/chat";
import { MixedText } from "@/components/mixed-text";
import { useSpeechSupport } from "@/components/practice/speak-task";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  boldParts,
  CHAT_MODES,
  MAX_MESSAGE_CHARS,
  type ChatMode,
} from "@/lib/ai/prompts";
import { chipClass } from "@/components/ui/field";
import { p } from "@/lib/i18n/practice";
import { recognise } from "@/lib/recognition";
import { WORD } from "@/lib/gloss-tokens";
import { formatNumber, locale, t } from "@/lib/i18n";
import {
  isEnglish,
  isSpeaking,
  pronounce,
  speakEnglish,
  stopSpeaking,
} from "@/lib/speech";
import { englishText } from "@/lib/spoken-text";
import { cn } from "@/lib/utils";

type Message = ChatState["messages"][number];

const POLL_MS = 1500;
const PERSIAN = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString(locale.lang === "fa" ? "fa-IR" : "de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

const noChanges = () => () => {};
/** Text with a time: the server does not know the time zone of the learner,
    so only the browser shows it. */
const LocalText = ({ text }: { text: () => string }) =>
  useSyncExternalStore(noChanges, text, () => "");

/** Direction of a line: by its first strong letter. */
const dirOf = (line: string) => {
  const fa = line.search(PERSIAN);
  const en = line.search(LATIN);
  if (fa === -1) return en === -1 ? locale.dir : "ltr";
  if (en === -1) return "rtl";
  return fa < en ? "rtl" : "ltr";
};

/** English words can be tapped to hear them. */
const speakableWords = (text: string) => {
  const parts: React.ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(WORD)) {
    parts.push(text.slice(end, match.index));
    parts.push(
      <span
        key={match.index}
        onClick={() => {
          // not while selecting text to copy it
          if (window.getSelection()?.isCollapsed !== false) pronounce(match[0]);
        }}
        className="cursor-pointer decoration-dotted underline-offset-4 hover:underline active:text-brand-500"
      >
        {match[0]}
      </span>
    );
    end = match.index + match[0].length;
  }
  parts.push(text.slice(end));
  return parts;
};

/** Plain text; only **bold** is formatted (never HTML). */
const RichText = ({
  text,
  speakable = false,
}: {
  text: string;
  speakable?: boolean;
}) => (
  <>
    {text.split("\n").map((line, i) => {
      const dir = dirOf(line);
      return (
        <p
          key={i}
          dir={dir}
          className="min-h-[1em] whitespace-pre-wrap break-words"
        >
          {boldParts(line).map((part, j) =>
            part.bold ? (
              <strong key={j}>
                <MixedText
                  text={part.text}
                  base={dir}
                  render={speakable ? speakableWords : undefined}
                />
              </strong>
            ) : (
              <MixedText
                key={j}
                text={part.text}
                base={dir}
                render={speakable ? speakableWords : undefined}
              />
            )
          )}
        </p>
      );
    })}
  </>
);

const errorText = (message: Message) => {
  if (message.errorKind === "limits" && message.error)
    return t.chat.limits(timeOf(message.error));
  if (message.errorKind === "interrupted") return t.chat.interrupted;
  if (message.errorKind === "none") return t.chat.none;
  let reasons: { provider: string; kind: keyof typeof t.chat.reasons }[] = [];
  try {
    reasons = JSON.parse(message.error ?? "[]");
  } catch {
    reasons = [];
  }
  const details = reasons
    .map((r) => `${r.provider}: ${t.chat.reasons[r.kind] ?? r.kind}`)
    .filter((line, i, list) => list.indexOf(line) === i);
  return [t.chat.failed, ...details].join("\n");
};

const statusLine = (status: ChatState["status"]) =>
  status
    .map((s) => {
      const text =
        s.state === "ready"
          ? t.chat.status.ready
          : s.state === "limit"
            ? t.chat.status.limit(timeOf(s.until!))
            : s.state === "error"
              ? t.chat.status.error(timeOf(s.until!))
              : t.chat.status[s.state];
      return `${s.name} ${text}`;
    })
    .join(" · ");

export const ChatView = ({
  initial,
  initialMode = "talk",
}: {
  initial: ChatState;
  initialMode?: ChatMode;
}) => {
  const [state, setState] = useState(initial);
  // error texts can contain a time, see LocalText
  const inBrowser = useSyncExternalStore(noChanges, () => true, () => false);
  const [mode, setMode] = useState<ChatMode>(initialMode);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const support = useSpeechSupport();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const listEnd = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  const waiting = state.messages.some((m) => m.status === "pending");
  const busy = waiting || pending;

  const refresh = useCallback(async () => {
    try {
      setState(await getChat());
    } catch {
      // try again with the next poll
    }
  }, []);

  // ask every 1.5 s while the AI writes (also after the phone was locked)
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(refresh, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [waiting, refresh]);

  // the speaker of a message reads its English text; a second tap stops it
  const spoken = useRef<number | null>(null);
  const readAloud = (message: Message) => {
    if (spoken.current === message.id && isSpeaking()) {
      stopSpeaking();
      return;
    }
    spoken.current = message.id;
    speakEnglish(englishText(message.content));
  };
  useEffect(() => stopSpeaking, []);

  const count = state.messages.length;
  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: "end" });
  }, [count, waiting]);

  // the text field grows with its text
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [draft]);

  // spoken round: say it, the AI answers, the answer is read aloud
  const speak = async () => {
    stopSpeaking();
    setListening(true);
    const { heard, blocked } = await recognise().result;
    setListening(false);
    if (heard[0]) send(heard[0]);
    else toast(blocked ? p.speaking.blocked : p.speaking.nothing);
  };
  const last = state.messages.at(-1);
  const lastId = last?.status === "done" ? last.id : undefined;
  const readTo = useRef(lastId);
  useEffect(() => {
    if (!last || lastId === undefined || readTo.current === lastId) return;
    readTo.current = lastId;
    if (last.role === "assistant" && last.mode === "speaking")
      speakEnglish(englishText(last.content));
  }, [last, lastId]);

  const send = (spokenText?: string) => {
    const text = (spokenText ?? draft).trim();
    if (!text || busy) return;
    if (text.length > MAX_MESSAGE_CHARS) {
      toast.error(t.chat.tooLong(formatNumber(MAX_MESSAGE_CHARS)));
      return;
    }
    startTransition(async () => {
      const result = await sendChatMessage(text, mode);
      if ("error" in result) {
        toast.error(
          result.error === "busy"
            ? t.chat.busy
            : result.error === "tooLong"
              ? t.chat.tooLong(formatNumber(MAX_MESSAGE_CHARS))
              : t.errors.generic
        );
        return;
      }
      setDraft("");
      await refresh();
    });
  };

  const retry = (id: number) =>
    startTransition(async () => {
      const result = await retryChatMessage(id);
      if ("error" in result && result.error === "busy")
        toast.error(t.chat.busy);
      await refresh();
    });

  const reset = () =>
    startTransition(async () => {
      await clearChat();
      setConfirmOpen(false);
      await refresh();
    });

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends on a computer; on a phone it makes a new line
    const desktop = window.matchMedia("(pointer: fine)").matches;
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      desktop &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send();
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-80px)] w-full max-w-[720px] flex-col px-3 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          {t.chat.title}
        </h1>
        {state.configured && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={pending || count === 0}
          >
            <Trash2 className="me-2 h-4 w-4" />
            {t.chat.newChat}
          </Button>
        )}
        {state.configured && (
          <p className="w-full text-xs text-muted-foreground" dir="auto">
            <LocalText text={() => statusLine(state.status)} />
          </p>
        )}
      </header>

      {!state.configured ? (
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm leading-relaxed">
          <h2 className="text-lg font-bold">{t.chat.setupTitle}</h2>
          <p>{t.chat.setupIntro}</p>
          <ul className="list-disc space-y-1 ps-5" dir="ltr">
            <li>Requesty: app.requesty.ai/api-keys → REQUESTY_API_KEY</li>
            <li>Z.ai: z.ai/manage-apikey/apikey-list → ZAI_API_KEY</li>
            <li>AIHubMix: console.aihubmix.com → AIHUBMIX_API_KEY</li>
            <li>SEA-LION: playground.sea-lion.ai → SEALION_API_KEY</li>
            <li>Agnes AI: platform.agnes-ai.com → AGNES_API_KEY</li>
            <li>OrcaRouter: orcarouter.ai → ORCAROUTER_API_KEY</li>
            <li>Runcrate: runcrate.ai/inference/free → RUNCRATE_API_KEY</li>
            <li>Vercel: vercel.com/ai-gateway → VERCEL_AI_API_KEY</li>
            <li>AxForge: console.axforge.ai → AXFORGE_API_KEY</li>
            <li>Kilo + OVHcloud: AI_KEYLESS=kilo,ovh</li>
            <li>Ollama: OLLAMA_URL + OLLAMA_MODEL</li>
          </ul>
          <p>
            <MixedText text={t.chat.setupSteps} />
          </p>
          <p className="rounded-xl bg-lingo-goldSoft p-3 text-lingo-goldForeground">
            {t.chat.setupPrivacy}
          </p>
        </section>
      ) : (
        <>
          <div
            className="flex-1 space-y-3 overflow-y-auto py-2"
            aria-live="polite"
          >
            {count === 0 && (
              <p className="py-8 text-center text-muted-foreground">
                {t.chat.empty} {t.chat.tapWord}
                <span className="mt-4 block text-sm">{t.chat.setupPrivacy}</span>
              </p>
            )}
            {state.messages.map((message) => {
              const own = message.role === "user";
              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex flex-col",
                    own ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[88%] rounded-2xl border px-4 py-2 text-[15px] leading-relaxed",
                      own
                        ? "border-brand-300 bg-lingo-primarySoft text-foreground"
                        : "border-border bg-card text-foreground",
                      message.status === "error" &&
                        "border-lingo-danger/60 bg-lingo-dangerSoft text-lingo-danger"
                    )}
                  >
                    {message.status === "pending" ? (
                      <p className="animate-pulse text-muted-foreground">
                        {t.chat.thinking}
                      </p>
                    ) : message.status === "error" ? (
                      <div className="space-y-2">
                        <RichText text={inBrowser ? errorText(message) : ""} />
                        {message.errorKind !== "none" && (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => retry(message.id)}
                            disabled={busy}
                          >
                            <RotateCcw className="me-2 h-4 w-4" />
                            {t.chat.retry}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <RichText text={message.content} speakable />
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
                    {message.status !== "pending" &&
                      message.status !== "error" &&
                      isEnglish(message.content) && (
                        <button
                          type="button"
                          onClick={() => readAloud(message)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-brand-600 hover:bg-brand-50"
                        >
                          <Volume2 className="h-4 w-4" />
                          {t.chat.readAloud}
                        </button>
                      )}
                    <LocalText
                      text={() =>
                        [
                          t.chat.modes[message.mode as ChatMode] ??
                            message.mode,
                          own ? t.chat.you : message.provider,
                          timeOf(message.createdAt),
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      }
                    />
                  </div>
                </div>
              );
            })}
            <div ref={listEnd} />
          </div>

          <div className="border-t-2 pb-3 pt-2">
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label={t.chat.title}>
              {CHAT_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  onClick={() => setMode(m)}
                  className={cn(chipClass(mode === m), "shrink-0")}
                >
                  {t.chat.modes[m]}
                </button>
              ))}
            </div>
            {mode === "speaking" && support && support !== "recognise" && (
              <p className="mb-2 text-sm text-muted-foreground">
                {support === "insecure"
                  ? p.speaking.insecure
                  : p.speaking.unsupported}
              </p>
            )}
            <div className="flex items-end gap-2">
              <textarea
                ref={input}
                rows={1}
                value={draft}
                dir="auto"
                aria-label={t.chat.input}
                maxLength={MAX_MESSAGE_CHARS}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-input bg-card px-4 py-3 text-base"
              />
              {mode === "speaking" && support === "recognise" && (
                <Button
                  type="button"
                  size="icon"
                  variant={listening ? "danger" : "default"}
                  className="h-12 w-12 shrink-0"
                  onClick={speak}
                  disabled={busy || listening}
                  aria-label={p.speaking.speak}
                >
                  <Mic className="h-5 w-5" aria-hidden />
                </Button>
              )}
              <Button
                variant="secondary"
                size="icon"
                className="h-12 w-12 shrink-0"
                onClick={() => send()}
                disabled={busy || !draft.trim()}
                aria-label={t.chat.send}
              >
                <SendHorizontal
                  className={cn(
                    "h-5 w-5",
                    locale.dir === "rtl" && "rotate-180"
                  )}
                />
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold">
              {t.chat.confirmTitle}
            </DialogTitle>
            <DialogDescription className="text-center text-base">
              {t.chat.confirmText}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <div className="flex w-full flex-col gap-3">
              <Button variant="danger" onClick={reset} disabled={pending}>
                {t.chat.confirmYes}
              </Button>
              <Button
                variant="primaryOutline"
                onClick={() => setConfirmOpen(false)}
              >
                {t.chat.confirmNo}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

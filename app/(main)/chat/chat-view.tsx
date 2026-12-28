"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { RotateCcw, SendHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  clearChat,
  getChat,
  retryChatMessage,
  sendChatMessage,
  type ChatState,
} from "@/actions/chat";
import { MixedText } from "@/components/mixed-text";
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
import { formatNumber, locale, t } from "@/lib/i18n";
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

/** Direction of a line: by its first strong letter. */
const dirOf = (line: string) => {
  const fa = line.search(PERSIAN);
  const en = line.search(LATIN);
  if (fa === -1) return en === -1 ? locale.dir : "ltr";
  if (en === -1) return "rtl";
  return fa < en ? "rtl" : "ltr";
};

/** Plain text; only **bold** is formatted (never HTML). */
const RichText = ({ text }: { text: string }) => (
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
                <MixedText text={part.text} base={dir} />
              </strong>
            ) : (
              <MixedText key={j} text={part.text} base={dir} />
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

export const ChatView = ({ initial }: { initial: ChatState }) => {
  const [state, setState] = useState(initial);
  const [mode, setMode] = useState<ChatMode>("talk");
  const [draft, setDraft] = useState("");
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

  const send = () => {
    const text = draft.trim();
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
    <div className="mx-auto flex h-[calc(100dvh-74px)] w-full max-w-[720px] flex-col px-3 sm:px-6 lg:h-[calc(100dvh-24px)]">
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <h1 className="text-2xl font-bold text-neutral-800 dark:text-neutral-100">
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
            {statusLine(state.status)}
          </p>
        )}
      </header>

      {!state.configured ? (
        <section className="space-y-3 rounded-2xl border-2 p-4 text-sm leading-relaxed">
          <h2 className="text-lg font-bold">{t.chat.setupTitle}</h2>
          <p>{t.chat.setupIntro}</p>
          <ul className="list-disc space-y-1 ps-5" dir="ltr">
            <li>Groq: console.groq.com/keys → GROQ_API_KEY</li>
            <li>Cerebras: cloud.cerebras.ai → CEREBRAS_API_KEY</li>
            <li>Google Gemini: aistudio.google.com/apikey → GEMINI_API_KEY</li>
            <li>Mistral: console.mistral.ai → MISTRAL_API_KEY</li>
            <li>OpenRouter: openrouter.ai → OPENROUTER_API_KEY</li>
            <li>NVIDIA: build.nvidia.com → NVIDIA_API_KEY</li>
            <li>
              Cloudflare: dash.cloudflare.com → CLOUDFLARE_ACCOUNT_ID +
              CLOUDFLARE_API_TOKEN
            </li>
            <li>Cohere: dashboard.cohere.com → COHERE_API_KEY</li>
            <li>Ollama: OLLAMA_URL + OLLAMA_MODEL</li>
          </ul>
          <p>
            <MixedText text={t.chat.setupSteps} />
          </p>
          <p className="rounded-xl bg-amber-50 p-3 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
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
                {t.chat.empty}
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
                      "max-w-[88%] rounded-2xl border-2 px-4 py-2 text-[15px] leading-relaxed",
                      own
                        ? "text-brand-900 border-brand-300 bg-brand-50 dark:border-brand-500 dark:bg-brand-500/15 dark:text-neutral-50"
                        : "border-slate-200 bg-white text-slate-800 dark:border-border dark:bg-card dark:text-card-foreground",
                      message.status === "error" &&
                        "border-lingo-danger/60 bg-lingo-dangerSoft text-lingo-danger dark:bg-lingo-danger/10"
                    )}
                  >
                    {message.status === "pending" ? (
                      <p className="animate-pulse text-muted-foreground">
                        {t.chat.thinking}
                      </p>
                    ) : message.status === "error" ? (
                      <div className="space-y-2">
                        <RichText text={errorText(message)} />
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
                      <RichText text={message.content} />
                    )}
                  </div>
                  <p className="mt-1 px-1 text-[11px] text-muted-foreground">
                    {[
                      t.chat.modes[message.mode as ChatMode] ?? message.mode,
                      own ? t.chat.you : message.provider,
                      timeOf(message.createdAt),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              );
            })}
            <div ref={listEnd} />
          </div>

          <div className="border-t-2 pb-3 pt-2">
            <div className="mb-2 flex flex-wrap gap-1.5" role="radiogroup">
              {CHAT_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  onClick={() => setMode(m)}
                  className={cn(
                    "rounded-full border-2 px-3 py-1 text-sm font-bold",
                    mode === m
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-border dark:text-muted-foreground dark:hover:bg-accent"
                  )}
                >
                  {t.chat.modes[m]}
                </button>
              ))}
            </div>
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
                className="min-h-12 min-w-0 flex-1 resize-none rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-brand-500 dark:border-border dark:bg-card"
              />
              <Button
                variant="secondary"
                size="icon"
                className="h-12 w-12 shrink-0"
                onClick={send}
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

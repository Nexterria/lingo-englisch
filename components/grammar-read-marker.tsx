"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import { CheckCircle2 } from "lucide-react";

const KEY = "lingo-grammar-read";

const readSet = () => {
  if (typeof window === "undefined") return new Set<string>();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed.filter(Boolean));
  } catch {
    return new Set<string>();
  }
};

const saveSet = (set: Set<string>) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify([...set]));
};

const STORAGE_EVENT = "lingo-grammar-read-change";

const emitChange = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(STORAGE_EVENT));
};

const subscribe = (onStoreChange: () => void) => {
  if (typeof window === "undefined") return () => {};
  const notify = () => onStoreChange();
  window.addEventListener("storage", notify);
  window.addEventListener(STORAGE_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(STORAGE_EVENT, notify);
  };
};

type GrammarReadMarkerProps = {
  slug: string;
  autoMark?: boolean;
  labels?: {
    read: string;
    markRead: string;
    markUnread: string;
  };
};

const FALLBACK_LABELS = {
  read: "خوانده شد",
  markRead: "علامت‌گذاری به‌عنوان خوانده‌شده",
  markUnread: "علامت‌گذاری به‌عنوان خوانده‌نشده",
};

export const GrammarReadMarker = ({
  slug,
  autoMark,
  labels,
}: GrammarReadMarkerProps) => {
  const grammarTexts = labels ?? FALLBACK_LABELS;

  const safeTexts = {
    read: grammarTexts.read || FALLBACK_LABELS.read,
    markRead: grammarTexts.markRead || FALLBACK_LABELS.markRead,
    markUnread: grammarTexts.markUnread || FALLBACK_LABELS.markUnread,
  };

  const read = useSyncExternalStore(
    subscribe,
    () => readSet().has(slug),
    () => false
  );

  useEffect(() => {
    const set = readSet();
    if (!autoMark || !slug || set.has(slug)) return;
    set.add(slug);
    saveSet(set);
    emitChange();
  }, [autoMark, slug]);

  const label = useMemo(
    () => (read ? safeTexts.markUnread : safeTexts.markRead),
    [read, safeTexts.markRead, safeTexts.markUnread]
  );

  return (
    <button
      type="button"
      onClick={() => {
        const set = readSet();
        if (set.has(slug)) set.delete(slug);
        else set.add(slug);
        saveSet(set);
        emitChange();
      }}
      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-accent"
      aria-pressed={read}
      aria-label={label}
      title={label}
    >
      <CheckCircle2
        className={`h-3.5 w-3.5 ${read ? "text-emerald-500" : "text-slate-300 dark:text-slate-500"}`}
      />
      {read ? safeTexts.read : safeTexts.markRead}
    </button>
  );
};

"use client";

import { useMemo, useState } from "react";

import { CheckCircle2 } from "lucide-react";

import { t } from "@/lib/i18n";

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

type GrammarReadMarkerProps = {
  slug: string;
  autoMark?: boolean;
};

export const GrammarReadMarker = ({ slug, autoMark }: GrammarReadMarkerProps) => {
  const [read, setRead] = useState(() => {
    const set = readSet();
    if (autoMark && slug && !set.has(slug)) {
      set.add(slug);
      saveSet(set);
    }
    return set.has(slug);
  });

  const label = useMemo(
    () => (read ? t.grammar.markUnread : t.grammar.markRead),
    [read]
  );

  return (
    <button
      type="button"
      onClick={() => {
        const set = readSet();
        if (set.has(slug)) set.delete(slug);
        else set.add(slug);
        saveSet(set);
        setRead(set.has(slug));
      }}
      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-accent"
      aria-pressed={read}
      aria-label={label}
      title={label}
    >
      <CheckCircle2
        className={`h-3.5 w-3.5 ${read ? "text-emerald-500" : "text-slate-300 dark:text-slate-500"}`}
      />
      {read ? t.grammar.read : t.grammar.markRead}
    </button>
  );
};

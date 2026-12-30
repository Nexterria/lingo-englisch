"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import { createPortal } from "react-dom";

import { Volume2 } from "lucide-react";
import { toast } from "sonner";

import { noteWord } from "@/actions/notebook";
import { MixedText } from "@/components/mixed-text";
import {
  normalizeWord,
  WORD,
  type GlossEntry,
  type Glossary,
} from "@/lib/gloss-tokens";
import { locale, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { pronounce } from "@/lib/speech";
import { cn } from "@/lib/utils";

type GlossState = {
  /** words can be put in the notebook (reading) */
  notable: boolean;
  glossary: Glossary;
  openId: string | null;
  setOpenId: Dispatch<SetStateAction<string | null>>;
};

const GlossContext = createContext<GlossState | null>(null);

/** Makes the word hints available to every <GlossText> inside. */
export const GlossaryProvider = ({
  glossary,
  notable = false,
  children,
}: {
  glossary: Glossary;
  notable?: boolean;
  children: ReactNode;
}) => {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <GlossContext.Provider value={{ glossary, notable, openId, setOpenId }}>
      {children}
    </GlossContext.Provider>
  );
};

const POS: Record<string, string> = {
  noun: t.gloss.noun,
  verb: t.gloss.verb,
  adjective: t.gloss.adjective,
  adverb: t.gloss.adverb,
};

const NoteButton = ({ term }: { term: string }) => {
  const [noted, setNoted] = useState(false);
  return (
    <button
      type="button"
      disabled={noted}
      onClick={(e) => {
        e.stopPropagation();
        noteWord(term)
          .then(() => setNoted(true))
          .catch(() => toast.error(t.errors.generic));
      }}
      className="mt-2 min-h-11 w-full rounded-lg bg-lingo-primarySoft px-3 text-start text-sm font-bold text-brand-700"
    >
      {noted ? `✓ ${p.reading.noted}` : `+ ${p.reading.note}`}
    </button>
  );
};

export const GlossEntryView = ({ entry }: { entry: GlossEntry }) => (
  <div className="py-2 first:pt-0 last:pb-0">
    <div className="flex items-center gap-2" dir="ltr">
      <span lang="en" className="font-bold">
        {entry.term}
      </span>
      {entry.ipa && (
        <span className="text-xs text-muted-foreground">/{entry.ipa}/</span>
      )}
      {entry.partOfSpeech && POS[entry.partOfSpeech] && (
        <span className="text-xs italic text-muted-foreground">
          {POS[entry.partOfSpeech]}
        </span>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          pronounce(entry.term, entry.audioUrl);
        }}
        className="ms-auto rounded-full p-1 text-brand-500 hover:bg-brand-50"
        aria-label={`${t.lesson.listen}: ${entry.term}`}
      >
        <Volume2 className="h-4 w-4" />
      </button>
    </div>
    {entry.meaningsFa.length > 0 && (
      <ol dir="rtl" lang="fa" className="mt-1 space-y-0.5 text-start">
        {entry.meaningsFa.map((m, i) => (
          <li key={i} className="flex gap-1.5">
            {entry.meaningsFa.length > 1 && (
              <span className="text-muted-foreground">
                {new Intl.NumberFormat("fa-IR").format(i + 1)}.
              </span>
            )}
            <span>{m}</span>
          </li>
        ))}
      </ol>
    )}
    {entry.meaningsFa.length === 0 && entry.meaningEn && (
      <p dir="ltr" lang="en" className="mt-1">
        {entry.meaningEn}
      </p>
    )}
    {entry.synonyms.length > 0 && (
      <p dir="ltr" className="mt-1 text-xs text-muted-foreground">
        <span className="font-semibold">{t.gloss.synonyms}:</span>{" "}
        <span lang="en">{entry.synonyms.join(", ")}</span>
      </p>
    )}
  </div>
);

const GlossWord = ({
  text,
  entries,
}: {
  text: string;
  entries: GlossEntry[];
}) => {
  const ctx = useContext(GlossContext)!;
  const id = useId();
  const open = ctx.openId === id;
  const ref = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 320 });

  useEffect(() => {
    if (!open) return;
    const inside = (node: Node) =>
      ref.current?.contains(node) || popRef.current?.contains(node);
    const close = (e: PointerEvent) => {
      if (!inside(e.target as Node)) ctx.setOpenId(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && ctx.setOpenId(null);
    const hide = () => ctx.setOpenId(null);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [open, ctx]);

  // Placed below the word and kept inside the screen (phones!). Rendered
  // into <body>, so dialogs and transformed parents don't shift it.
  const show = () => {
    clearTimeout(closeTimer.current);
    const rect = ref.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(320, window.innerWidth - 16);
      const left = Math.min(
        Math.max(8, rect.left),
        window.innerWidth - width - 8
      );
      setPos({ top: rect.bottom, left, width });
    }
    ctx.setOpenId(id);
  };
  // Mouse: close a moment after leaving, unless the pointer moves onto the
  // hint itself (e.g. to press the speaker).
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    closeTimer.current = setTimeout(
      () => ctx.setOpenId((current) => (current === id ? null : current)),
      200
    );
  };
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") show();
  };

  return (
    <span
      ref={ref}
      className="relative inline-block"
      onPointerEnter={enter}
      onPointerLeave={leave}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          show();
        }}
        aria-expanded={open}
        className={cn(
          "cursor-help rounded underline decoration-dotted decoration-2 underline-offset-[6px] [font:inherit]",
          "decoration-input hover:decoration-brand-500",
          open &&
            "bg-brand-50 text-brand-700 decoration-brand-500"
        )}
      >
        {text}
      </button>
      {open &&
        createPortal(
          <span
            ref={popRef}
            role="tooltip"
            onPointerEnter={enter}
            onPointerLeave={leave}
            style={{ top: pos.top, left: pos.left, maxWidth: pos.width }}
            className="fixed z-[100] block w-max min-w-[12rem] whitespace-normal pt-2 text-start text-sm font-normal normal-case"
          >
            <span
              className="block divide-y rounded-xl border border-border bg-card p-3 leading-normal text-foreground shadow-lg"
              dir={locale.dir}
            >
              {entries.map((entry) => (
                <div key={entry.term} className="py-2 first:pt-0 last:pb-0">
                  <GlossEntryView entry={entry} />
                  {ctx.notable && <NoteButton term={entry.term} />}
                </div>
              ))}
            </span>
          </span>,
          document.body
        )}
    </span>
  );
};

/** Marks every known English word or phrase in a plain (Latin) text run. */
const glossify = (text: string, glossary: Glossary): ReactNode[] => {
  const words = [...text.matchAll(WORD)];
  const out: ReactNode[] = [];
  let pos = 0;
  let i = 0;
  while (i < words.length) {
    const m = words[i];
    // longest phrase first (up to 4 words), then the single word
    let match: { end: number; next: number; entries: GlossEntry[] } | null =
      null;
    let phrase = normalizeWord(m[0]);
    let end = m.index! + m[0].length;
    for (let n = 1; n < 4 && i + n < words.length; n++) {
      const w = words[i + n];
      if (!/^\s+$/.test(text.slice(end, w.index))) break;
      phrase += ` ${normalizeWord(w[0])}`;
      end = w.index! + w[0].length;
      const entries = glossary[phrase];
      if (entries?.some((e) => e.kind === "phrase"))
        match = { end, next: i + n + 1, entries };
    }
    if (!match && glossary[normalizeWord(m[0])])
      match = {
        end: m.index! + m[0].length,
        next: i + 1,
        entries: glossary[normalizeWord(m[0])],
      };

    if (match) {
      if (m.index! > pos) out.push(text.slice(pos, m.index));
      out.push(
        <GlossWord
          key={m.index}
          text={text.slice(m.index, match.end)}
          entries={match.entries}
        />
      );
      pos = match.end;
      i = match.next;
    } else i++;
  }
  if (pos < text.length) out.push(text.slice(pos));
  return out;
};

type GlossTextProps = {
  text: string;
  base?: "ltr" | "rtl";
  /** false: render plain text (e.g. while the hint would give the answer away) */
  enabled?: boolean;
};

/**
 * Text with word hints: tap or point at an English word to see its Persian
 * meanings and English synonyms. Without a GlossaryProvider it is plain text.
 */
export const GlossText = ({ text, base, enabled = true }: GlossTextProps) => {
  const ctx = useContext(GlossContext);
  if (!ctx || !enabled) return <MixedText text={text} base={base} />;
  return (
    <MixedText
      text={text}
      base={base}
      render={(part) => glossify(part, ctx.glossary)}
    />
  );
};

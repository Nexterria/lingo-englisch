/**
 * Picks the meaning a learner should learn first: the most common one.
 *
 * openjam orders its senses like WordNet, which is not by frequency
 * ("lazy" = "moving slowly and gently" comes before "not willing to work").
 * Better signals, in this order:
 *   1. content/meaning-overrides.csv: your own corrections (always win)
 *   2. the part of speech from the CEFR-J profile ("shy" is an adjective)
 *   3. Wiktionary translation tables: senses are listed with the most
 *      common one first (see scripts/import/wiktionary.ts)
 *   4. openjam's own order
 * The other meanings are kept, so the explanation can show them too.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";

import type { WiktionaryMeanings } from "./wiktionary";

export type SenseOption = {
  pos: string;
  fa: string;
  order: number;
};

/** A row of content/meaning-overrides.csv. */
export type MeaningOverride = { pos?: string; fa: string; example?: string };

export type MeaningChoice = {
  pos: string;
  /** the meaning to learn */
  fa: string;
  /** index in `senses` whose definition and example belong to `fa` */
  senseIndex: number;
  /** other meanings, most common first */
  others: string[];
  source: "override" | "wiktionary" | "openjam";
};

const MAX_OTHERS = 4;

/** Side meanings nobody needs in a lesson: rude, sexual or insulting ones
    ("frog": a French person, "fairy": a gay man). Only the other meanings
    are filtered, never the one to learn. */
const RUDE =
  /جنسی|جنس‌گرا|جنسیدن|تناسلی|فاحشه|شهوت|توهین‌آمیز|تحقیرآمیز|تحقیر‌آمیز|فرانسوی‌تبار|توالت|مستراح|پستان|(^|[\s،])کون($|[\s،])/;

/** "تنبل، بی‌انگیزه" → ["تنبل", "بی‌انگیزه"] (compares single terms). */
const terms = (fa: string) =>
  fa
    .replace(/\(.*?\)/g, "")
    .split(/[،,؛;/]/)
    .map((t) => t.trim())
    .filter(Boolean);

/** Spelling-neutral form: "روان‌شناس" = "روانشناس", "آنفلوانزا" = "انفلوانزا". */
const norm = (t: string) =>
  t
    .replace(/[\u064B-\u0652\u0670]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[\s\u200C]+/g, "");

/** The same word, also as infinitive ("لذت برد" = "لذت بردن") or as the
    head of a longer phrase ("پنبه خام" = "پنبه"). */
const sameTerm = (a: string, b: string) => {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na + "ن" === nb || nb + "ن" === na) return true;
  const headA = norm(a.trim().split(/\s+/)[0]);
  const headB = norm(b.trim().split(/\s+/)[0]);
  return headA === nb || headB === na;
};

const shares = (a: string, b: string[]) =>
  terms(a).some((t) => b.some((u) => sameTerm(t, u)));

/** A description rather than a translation: its first meaning has more
    than two words ("ماهواره طبیعی زمین" for "moon", "گروهی از انسان‌ها"
    for "people"). */
const isDescription = (fa: string) =>
  (terms(fa)[0] ?? "").split(/\s+/).length > 2;

const unique = (list: string[]) => [...new Set(list.filter(Boolean))];

/* ---------- how common a Persian word is ---------- */

/** Persian word → count in film subtitles (everyday language). */
export type Frequency = Map<string, number>;

// small words that say nothing about how common a meaning is
const FILLER = new Set(
  "کردن شدن داشتن دادن زدن گرفتن بودن است به از با در را و یا که برای".split(
    " "
  )
);

/** Count of a word; an infinitive is rare in film subtitles, so it also
    counts as its past form ("وزیدن" → "وزید"). */
const countOf = (word: string, freq: Frequency) => {
  const plain = word.replace(/\u200C/g, "");
  const direct = freq.get(word) ?? freq.get(plain) ?? 0;
  if (direct || !/[دت]ن$/.test(plain)) return direct;
  return freq.get(plain.slice(0, -1)) ?? 0;
};

/** How common a meaning is: its rarest content word ("مطالعه کردن" →
    "مطالعه"). 0 if a word is unknown. */
export const commonness = (term: string, freq: Frequency) => {
  const words = term
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const content = words.filter((w) => !FILLER.has(w));
  const list = content.length ? content : words;
  if (!list.length) return 0;
  return Math.min(...list.map((w) => countOf(w, freq)));
};

/** Wiktionary's words of one meaning without rare or old words
    ("درآموختن", "ارجاعیدن") that are not used in everyday Persian.
    Wiktionary's order stays (it puts the usual word first). */
const inUse = (list: string[], freq?: Frequency) =>
  freq?.size ? list.filter((t) => commonness(t, freq) > 0) : list;

/** Words found the other way round have no order of their own: the
    most common Persian word first ("شکلات" before "شوکولات"). */
const commonFirst = (list: string[], freq?: Frequency) => {
  if (!freq?.size) return list;
  return inUse(list, freq)
    .map((t, i) => ({ t, i, n: commonness(t, freq) }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.t);
};

/** How much more common Wiktionary's word must be to replace openjam's
    short meaning ("برکت" instead of "تصویب رسمی" for "blessing"). */
const MUCH_MORE_COMMON = 5;
const MIN_COMMON = 50;

export const FREQUENCY_FILE = path.join(
  process.cwd(),
  "content",
  "data",
  "fa-frequency.txt"
);

/** Reads "word count" lines (FrequencyWords, CC BY-SA 4.0). */
export const loadFrequency = (file = FREQUENCY_FILE): Frequency => {
  const map: Frequency = new Map();
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const [word, count] = line.trim().split(/\s+/);
    if (word && count && !map.has(word)) map.set(word, Number(count));
  }
  return map;
};

export const chooseMeaning = ({
  senses,
  cefrPos = [],
  wiktionary = [],
  override,
  freq,
}: {
  senses: SenseOption[];
  /** parts of speech of the word's lowest CEFR-J level */
  cefrPos?: string[];
  wiktionary?: WiktionaryMeanings;
  override?: MeaningOverride;
  /** Persian word frequencies, to prefer words in common use */
  freq?: Frequency;
}): MeaningChoice | null => {
  if (senses.length === 0 && !override) return null;
  const ordered = senses
    .map((s, index) => ({ ...s, index }))
    .sort((a, b) => a.order - b.order);
  const allPos = unique(ordered.map((s) => s.pos));

  // CEFR-J narrows the parts of speech (those of the lowest level);
  // Wiktionary's order, then openjam's, decides between the rest
  const cefr = cefrPos.filter((p) => allPos.includes(p));
  const allowed = cefr.length ? cefr : allPos;
  const pos =
    // your own correction always wins, also with a part of speech the word
    // list does not know ("he" is a pronoun, not helium)
    override?.pos ||
    wiktionary.find((w) => allowed.includes(w.pos))?.pos ||
    ordered.find((s) => allowed.includes(s.pos))?.pos ||
    "";

  const ofPos = ordered.filter((s) => s.pos === pos);
  const candidates = ofPos.length ? ofPos : ordered;
  // only meanings of the same part of speech ("call" the noun is not
  // "صدا زدن")
  const wiktRaw = wiktionary.filter((w) => w.pos === pos);
  const wiktOfPos = wiktRaw
    .map((w) => ({
      ...w,
      fa: w.reverse ? commonFirst(w.fa, freq) : inUse(w.fa, freq),
    }))
    .filter((w) => w.fa.length > 0);
  const wiktWords = wiktOfPos[0]?.fa.slice(0, 2).join("، ") ?? "";
  // Wiktionary's own first word is in much wider use than openjam's
  // meaning. Only its first word counts: a common word further down the
  // list can be another meaning ("text": نوشتار, کتاب).
  const muchMoreCommon = (openjamFa: string) => {
    const first = wiktRaw[0]?.reverse ? wiktOfPos[0]?.fa[0] : wiktRaw[0]?.fa[0];
    if (!freq?.size || !first) return false;
    const w = commonness(first, freq);
    const o = commonness(terms(openjamFa)[0] ?? "", freq);
    return w >= MIN_COMMON && w >= o * MUCH_MORE_COMMON;
  };

  let fa: string;
  let sense = candidates[0];
  let source: MeaningChoice["source"];
  // Wiktionary's first two meanings, matched with openjam's text
  const match = wiktOfPos
    .slice(0, 3)
    .map((w) => ({ w, s: candidates.find((s) => shares(s.fa, w.fa)) }))
    .find((m) => !!m.s);
  if (override) {
    fa = override.fa;
    // Without a matching sense there is no example and no definition: the
    // ones of another meaning ("pm": post-mortem) would explain it wrongly.
    const same = ofPos.find((s) => shares(s.fa, terms(override.fa)));
    return {
      pos,
      fa,
      senseIndex: same?.index ?? -1,
      others: [],
      source: "override",
    };
  } else if (match?.s && !isDescription(match.s.fa)) {
    // openjam's text is longer and checked: "تنبل، بی‌انگیزه برای کار"
    sense = match.s;
    fa = match.s.fa;
    source = "openjam";
  } else if (match?.s) {
    // same meaning, but openjam describes it ("قایق کوچک برای سفر در آب"):
    // learn Wiktionary's words ("قایق"), keep openjam's example
    sense = match.s;
    fa = match.w.fa.slice(0, 2).join("، ");
    source = "wiktionary";
  } else if (
    wiktWords &&
    (isDescription(sense?.fa ?? "") || muchMoreCommon(sense?.fa ?? ""))
  ) {
    // openjam only has a description ("خیال یا یادی که ...") or a rare
    // word; Wiktionary has the word in everyday use ("روح")
    fa = wiktWords;
    source = "wiktionary";
  } else {
    fa = sense?.fa ?? "";
    source = "openjam";
  }
  if (!fa) return null;

  const main = terms(fa);
  const others = unique([
    ...wiktionary.map((w) => w.fa.slice(0, 2).join("، ")),
    ...ordered.map((s) => s.fa),
  ])
    .filter((m) => m !== fa && !shares(m, main) && !RUDE.test(m))
    .slice(0, MAX_OTHERS);

  return { pos, fa, senseIndex: sense?.index ?? -1, others, source };
};

/* ---------- your own corrections ---------- */

export const OVERRIDES_FILE = path.join(
  process.cwd(),
  "content",
  "meaning-overrides.csv"
);

/** english → { pos, fa } from content/meaning-overrides.csv */
export const loadMeaningOverrides = (file = OVERRIDES_FILE) => {
  const map = new Map<string, MeaningOverride>();
  if (!existsSync(file)) return map;
  const rows = parse(readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    comment: "#",
  }) as {
    english: string;
    pos?: string;
    meaning_fa: string;
    example_en?: string;
  }[];
  for (const row of rows)
    if (row.english && row.meaning_fa)
      map.set(row.english.toLowerCase(), {
        pos: row.pos || undefined,
        fa: row.meaning_fa,
        example: row.example_en || undefined,
      });
  return map;
};

/* ---------- words nobody should learn ---------- */

export const EXCLUDED_FILE = path.join(
  process.cwd(),
  "content",
  "excluded-words.csv"
);

/** english → "all" or "lessons" from content/excluded-words.csv */
export const loadExcludedWords = (file = EXCLUDED_FILE) => {
  const map = new Map<string, "all" | "lessons">();
  if (!existsSync(file)) return map;
  const rows = parse(readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    comment: "#",
  }) as { english: string; scope?: string }[];
  for (const row of rows)
    if (row.english)
      map.set(
        row.english.toLowerCase(),
        row.scope === "lessons" ? "lessons" : "all"
      );
  return map;
};

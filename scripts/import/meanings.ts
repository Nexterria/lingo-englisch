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

/** "تنبل، بی‌انگیزه" → ["تنبل", "بی‌انگیزه"] (compares single terms). */
const terms = (fa: string) =>
  fa
    .replace(/\(.*?\)/g, "")
    .split(/[،,؛;/]/)
    .map((t) => t.trim())
    .filter(Boolean);

const shares = (a: string, b: string[]) => {
  const ta = terms(a);
  return b.some((t) => ta.includes(t));
};

/** A description rather than a translation: more than three words. */
const isDescription = (fa: string) =>
  fa
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/).length > 3;

const unique = (list: string[]) => [...new Set(list.filter(Boolean))];

export const chooseMeaning = ({
  senses,
  cefrPos = [],
  wiktionary = [],
  override,
}: {
  senses: SenseOption[];
  /** parts of speech of the word's lowest CEFR-J level */
  cefrPos?: string[];
  wiktionary?: WiktionaryMeanings;
  override?: { pos?: string; fa: string };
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
    (override?.pos && allPos.includes(override.pos) && override.pos) ||
    wiktionary.find((w) => allowed.includes(w.pos))?.pos ||
    ordered.find((s) => allowed.includes(s.pos))?.pos ||
    override?.pos ||
    "";

  const ofPos = ordered.filter((s) => s.pos === pos);
  const candidates = ofPos.length ? ofPos : ordered;
  // only meanings of the same part of speech ("call" the noun is not
  // "صدا زدن")
  const wiktOfPos = wiktionary.filter((w) => w.pos === pos);

  let fa: string;
  let sense = candidates[0];
  let source: MeaningChoice["source"];
  // Wiktionary's first two meanings, matched with openjam's text
  const matched = wiktOfPos
    .slice(0, 2)
    .map((w) => candidates.find((s) => shares(s.fa, w.fa)))
    .find((s) => !!s);
  if (override) {
    fa = override.fa;
    sense = candidates.find((s) => shares(s.fa, terms(override.fa))) ?? sense;
    source = "override";
  } else if (matched) {
    // openjam's text is longer and checked: "تنبل، بی‌انگیزه برای کار"
    sense = matched;
    fa = matched.fa;
    source = "openjam";
  } else if (wiktOfPos.length && isDescription(sense?.fa ?? "")) {
    // openjam only has a description ("خیال یا یادی که ..."), Wiktionary
    // has the word itself ("روح")
    fa = wiktOfPos[0].fa.slice(0, 2).join("، ");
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
    .filter((m) => m !== fa && !shares(m, main))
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
  const map = new Map<string, { pos?: string; fa: string }>();
  if (!existsSync(file)) return map;
  const rows = parse(readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    comment: "#",
  }) as { english: string; pos?: string; meaning_fa: string }[];
  for (const row of rows)
    if (row.english && row.meaning_fa)
      map.set(row.english.toLowerCase(), {
        pos: row.pos || undefined,
        fa: row.meaning_fa,
      });
  return map;
};

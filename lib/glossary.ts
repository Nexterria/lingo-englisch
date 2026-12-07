import { inArray } from "drizzle-orm";

import db from "@/db/drizzle";
import { glossary, glossaryForms } from "@/db/schema";

import {
  glossKeys,
  lookupParts,
  type GlossEntry,
  type Glossary,
} from "./gloss-tokens";

/** Simple stems for words that are not listed as a form ("hurrying"). */
const stems = (w: string) => {
  const out: string[] = [];
  if (w.endsWith("ies")) out.push(`${w.slice(0, -3)}y`);
  if (w.endsWith("es")) out.push(w.slice(0, -2));
  if (w.endsWith("s")) out.push(w.slice(0, -1));
  if (w.endsWith("ied")) out.push(`${w.slice(0, -3)}y`);
  if (w.endsWith("ed")) out.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith("ing")) out.push(w.slice(0, -3), `${w.slice(0, -3)}e`);
  if (w.endsWith("ly")) out.push(w.slice(0, -2));
  if (w.endsWith("er")) out.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith("est")) out.push(w.slice(0, -3), w.slice(0, -2));
  return out.filter((s) => s.length > 1);
};

/**
 * Looks up every English word and phrase of the given texts. Returns only
 * what was found, so the client can mark exactly these words.
 */
export const getGlossary = async (texts: (string | null | undefined)[]) => {
  const keys = new Set<string>();
  for (const text of texts)
    if (text) glossKeys(text).forEach((k) => keys.add(k));
  if (keys.size === 0) return {} as Glossary;

  // key → candidate terms, in order of preference
  const candidates = new Map<string, string[]>();
  for (const key of keys)
    candidates.set(key, key.includes(" ") ? [key] : lookupParts(key));

  const singles = [
    ...new Set([...candidates.values()].flat().filter((k) => !k.includes(" "))),
  ];
  const forms = singles.length
    ? await db
        .select()
        .from(glossaryForms)
        .where(inArray(glossaryForms.form, singles))
    : [];
  const termsByForm = new Map<string, string[]>();
  for (const f of forms) {
    if (!termsByForm.has(f.form)) termsByForm.set(f.form, []);
    termsByForm.get(f.form)!.push(f.term);
  }

  const wanted = new Set<string>();
  for (const terms of candidates.values())
    for (const term of terms) {
      wanted.add(term);
      termsByForm.get(term)?.forEach((t) => wanted.add(t));
      if (!term.includes(" ")) stems(term).forEach((s) => wanted.add(s));
    }

  const rows = await db
    .select({
      level: glossary.level,
      term: glossary.term,
      kind: glossary.kind,
      ipa: glossary.ipa,
      audioUrl: glossary.audioUrl,
      partOfSpeech: glossary.partOfSpeech,
      meaningsFa: glossary.meaningsFa,
      meaningEn: glossary.meaningEn,
      synonyms: glossary.synonyms,
    })
    .from(glossary)
    .where(inArray(glossary.term, [...wanted]));
  const levelOf = new Map(rows.map((r) => [r.term, r.level]));
  const byTerm = new Map<string, GlossEntry>(
    rows.map((r) => {
      const entry: GlossEntry & { level?: string | null } = { ...r };
      delete entry.level;
      return [r.term, entry];
    })
  );
  const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const rank = (e: GlossEntry) => {
    const i = LEVELS.indexOf(levelOf.get(e.term) ?? "");
    return i < 0 ? 6 : i;
  };

  const result: Glossary = {};
  for (const [key, terms] of candidates) {
    const entries: GlossEntry[] = [];
    const push = (term: string) => {
      const entry = byTerm.get(term);
      if (entry && !entries.includes(entry)) entries.push(entry);
      return !!entry;
    };
    for (const term of terms) {
      const direct = push(term);
      const viaForm = (termsByForm.get(term) ?? []).map(push).some(Boolean);
      if (!direct && !viaForm && !term.includes(" "))
        stems(term).find((s) => push(s));
    }
    if (entries.length === 0) continue;
    // "are" → be (A1) instead of the unit of area (C2): drop rare entries
    // when a common one exists, common ones first
    entries.sort((a, b) => rank(a) - rank(b));
    const best = rank(entries[0]);
    result[key] = entries.filter(
      (e, i) => i === 0 || e.kind === "phrase" || rank(e) <= Math.max(best, 3)
    );
  }
  return result;
};

/** Every text of a lesson that may get word hints. */
export const lessonTexts = (
  challenges: {
    question: string;
    explanation: string | null;
    challengeOptions: { text: string }[];
  }[]
) =>
  challenges.flatMap((c) => [
    c.question,
    c.explanation,
    ...c.challengeOptions.map((o) => o.text.split("=")[0]),
  ]);

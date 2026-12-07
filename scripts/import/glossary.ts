/**
 * Glossary for the word hints in lessons (tap or hover a word): every openjam
 * word with all its Persian meanings, English synonyms and inflected forms,
 * plus phrases from EnglishCue (phrasal verbs, idioms, collocations).
 *
 * Synonyms: openjam's senses come from WordNet, so senses that share the
 * same English definition belong to the same WordNet synset (= synonyms).
 */
import { parse } from "csv-parse/sync";

import { fetchCached } from "./fetch";
import { FUNCTION_WORDS } from "./function-words";
import { loadCefrj } from "./openjam";

const OPENJAM_TAG = "v0.8.1";
const OPENJAM = `https://raw.githubusercontent.com/amirj4m/openjam/${OPENJAM_TAG}/data/json`;
const ENGLISHCUE = "https://englishcue.app/datasets";

export type GlossaryEntry = {
  term: string;
  kind: "word" | "phrase";
  level: string | null;
  partOfSpeech: string | null;
  ipa: string | null;
  audioUrl: string | null;
  meaningsFa: string[];
  meaningEn: string | null;
  synonyms: string[];
  source: string;
};

export type GlossaryForm = { form: string; term: string };

type OjWord = {
  id: string;
  english: string;
  frequency_rank: number | null;
  level: string;
  senses: {
    id: string;
    part_of_speech: string;
    sense_order: number;
    definition_en: string;
  }[];
};

const json = async <T>(file: string, refresh: boolean) =>
  JSON.parse(
    await fetchCached(
      `${OPENJAM}/${file}`,
      `openjam-${OPENJAM_TAG}-${file}`,
      refresh
    )
  ) as T;

const MAX_MEANINGS = 4;
const MAX_SYNONYMS = 6;

const loadOpenjam = async (refresh: boolean) => {
  const [words, translations, phonetics, forms, cefrj] = await Promise.all([
    json<OjWord[]>("words_en.json", refresh),
    json<{ sense_id: string; meaning: string }[]>(
      "translations_fa.json",
      refresh
    ),
    json<{ word_id: string; ipa: string | null; audio_url: string | null }[]>(
      "phonetics.json",
      refresh
    ),
    json<{ form: string; word_id: string }[]>("word_forms.json", refresh),
    loadCefrj(refresh),
  ]);

  const faBySense = new Map(translations.map((t) => [t.sense_id, t.meaning]));
  const phonBy = new Map(phonetics.map((p) => [p.word_id, p]));
  const rank = (w: OjWord) => w.frequency_rank ?? 999_999;

  // definition → words that have a sense with exactly this definition
  const byDefinition = new Map<string, OjWord[]>();
  for (const w of words)
    for (const s of w.senses) {
      if (!s.definition_en) continue;
      if (!byDefinition.has(s.definition_en))
        byDefinition.set(s.definition_en, []);
      byDefinition.get(s.definition_en)!.push(w);
    }

  const entries: GlossaryEntry[] = [];
  const termById = new Map<string, string>();

  for (const w of words) {
    const senses = [...w.senses].sort((a, b) => a.sense_order - b.sense_order);
    const meaningsFa = [
      ...new Set(
        senses
          .map((s) => faBySense.get(s.id)?.trim())
          .filter((m): m is string => !!m)
      ),
    ].slice(0, MAX_MEANINGS);
    if (meaningsFa.length === 0) continue;

    const synonyms = new Map<string, number>();
    for (const s of senses.slice(0, 3))
      for (const other of byDefinition.get(s.definition_en) ?? [])
        if (!other.english.toLowerCase().startsWith(w.english.toLowerCase()))
          synonyms.set(
            other.english,
            Math.min(synonyms.get(other.english) ?? Infinity, rank(other))
          );

    const term = w.english.toLowerCase();
    termById.set(w.id, term);
    const phon = phonBy.get(w.id);
    entries.push({
      term,
      kind: "word",
      level: cefrj.get(term) ?? (w.level || null),
      partOfSpeech: senses[0]?.part_of_speech ?? null,
      ipa: phon?.ipa ?? null,
      audioUrl: phon?.audio_url ?? null,
      meaningsFa,
      meaningEn: senses[0]?.definition_en ?? null,
      synonyms: [...synonyms.entries()]
        .sort((a, b) => a[1] - b[1])
        .map(([word]) => word)
        .slice(0, MAX_SYNONYMS),
      source: "openjam",
    });
  }

  const formList: GlossaryForm[] = [];
  const seen = new Set<string>();
  for (const f of forms) {
    const term = termById.get(f.word_id);
    const form = f.form?.toLowerCase().trim();
    if (!term || !form || form === term) continue;
    const key = `${form}\t${term}`;
    if (seen.has(key)) continue;
    seen.add(key);
    formList.push({ form, term });
  }

  return { entries, forms: formList };
};

const loadPhrases = async (refresh: boolean) => {
  const csv = async (name: string) =>
    parse(
      await fetchCached(
        `${ENGLISHCUE}/${name}.csv`,
        `englishcue-${name}.csv`,
        refresh
      ),
      {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
        relax_column_count: true,
      }
    ) as Record<string, string>[];

  const entries = new Map<string, GlossaryEntry>();
  const add = (
    phrase: string | undefined,
    meaning: string | undefined,
    level: string | undefined,
    synonyms = ""
  ) => {
    const term = phrase?.toLowerCase().trim();
    if (!term || !term.includes(" ") || !meaning) return;
    const existing = entries.get(term);
    if (existing) {
      // several senses of the same phrase: keep them all (up to 3)
      if (existing.meaningEn && existing.meaningEn.split(" · ").length < 3)
        existing.meaningEn += ` · ${meaning}`;
      return;
    }
    entries.set(term, {
      term,
      kind: "phrase",
      level: level || null,
      partOfSpeech: null,
      ipa: null,
      audioUrl: null,
      meaningsFa: [],
      meaningEn: meaning,
      synonyms: synonyms
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, MAX_SYNONYMS),
      source: "englishcue",
    });
  };

  for (const [name, read] of [
    [
      "english-phrasal-verbs",
      (r: Record<string, string>) =>
        add(r.phrasal_verb, r.meaning, r.level, r.synonyms),
    ],
    [
      "english-idioms",
      (r: Record<string, string>) => add(r.idiom, r.meaning, r.level),
    ],
    [
      "english-collocations",
      (r: Record<string, string>) => add(r.collocation, r.meaning, r.level),
    ],
  ] as const) {
    try {
      (await csv(name)).forEach(read);
    } catch (error) {
      console.warn(
        `  glossary: ${name} skipped (${error instanceof Error ? error.message : error})`
      );
    }
  }
  return [...entries.values()];
};

export const buildGlossary = async (refresh: boolean) => {
  const openjam = await loadOpenjam(refresh);
  const phon = new Map(openjam.entries.map((e) => [e.term, e]));
  const small: GlossaryEntry[] = Object.entries(FUNCTION_WORDS).map(
    ([term, { fa, pos }]) => ({
      term,
      kind: "word",
      level: "A1",
      partOfSpeech: pos ?? null,
      ipa: phon.get(term)?.ipa ?? null,
      audioUrl: phon.get(term)?.audioUrl ?? null,
      meaningsFa: fa,
      meaningEn: null,
      synonyms: [],
      source: "lingo",
    })
  );
  const entries = [
    ...small,
    ...openjam.entries.filter((e) => !FUNCTION_WORDS[e.term]),
  ];
  // "am", "is", "are" … have their own entries now
  const forms = openjam.forms.filter((f) => !FUNCTION_WORDS[f.form]);
  const phrases = await loadPhrases(refresh);
  const known = new Set(entries.map((e) => e.term));
  return {
    entries: [...entries, ...phrases.filter((p) => !known.has(p.term))],
    forms,
  };
};

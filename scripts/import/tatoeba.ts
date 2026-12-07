/**
 * Sentence translation exercises from Tatoeba (CC BY 2.0 FR): English
 * sentences with their Persian translation. Tatoeba can't be downloaded
 * automatically as a language pair, so download it once by hand:
 *
 *   tatoeba.org → Downloads → "Sentence pairs"
 *   Sentence language: English, Translation language: Persian (pes)
 *
 * and save the file as content/sources/tatoeba-eng-pes.tsv
 * (the .tsv inside the downloaded archive). Without the file this step is
 * skipped.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { chunk, LEVELS, levelIndex, type ExerciseRow } from "./rows";

export const TATOEBA_FILE = path.join(
  process.cwd(),
  "content",
  "sources",
  "tatoeba-eng-pes.tsv"
);

const PERSIAN = /[؀-ۿ]/;
const LATIN = /[A-Za-z]/;
const MAX_PER_LEVEL = 150;
const PER_LESSON = 6;

type Pair = { en: string; fa: string; level: string };

const words = (s: string) => s.split(/\s+/).filter(Boolean);
const tokens = (s: string) =>
  [...s.toLowerCase().matchAll(/[a-z]+(?:'[a-z]+)?/g)].map((m) => m[0]);

/** Reads the TSV no matter if it has 2 (en, fa) or 4 (id, en, id, fa) columns. */
const readPairs = (file: string) => {
  const pairs: { en: string; fa: string }[] = [];
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const cols = line.split("\t").map((c) => c.trim());
    const en = cols.find((c) => LATIN.test(c) && !PERSIAN.test(c));
    const fa = cols.find((c) => PERSIAN.test(c));
    if (en && fa) pairs.push({ en, fa });
  }
  return pairs;
};

/**
 * @param levelOf CEFR level of a word (or its base form), if known
 */
export const buildTranslationRows = (
  course: string,
  maxLevel: string,
  levelOf: (word: string) => string | undefined
): ExerciseRow[] => {
  if (!existsSync(TATOEBA_FILE))
    throw new Error(
      `no file ${path.relative(process.cwd(), TATOEBA_FILE)} (see scripts/import/tatoeba.ts)`
    );

  const seen = new Set<string>();
  const byLevel = new Map<string, Pair[]>();

  for (const { en, fa } of readPairs(TATOEBA_FILE)) {
    const enWords = words(en);
    const faWords = words(fa);
    if (enWords.length < 3 || enWords.length > 9) continue;
    if (faWords.length < 2 || faWords.length > 12) continue;
    const key = en.toLowerCase();
    if (seen.has(key)) continue;

    // level of the sentence = level of its hardest known word
    let level = "A1";
    let unknown = 0;
    // Names (capitalised, not at the start) don't count: "Tom", "Mary"
    const names = new Set(
      enWords
        .slice(1)
        .filter((w) => /^[A-Z][a-z]/.test(w))
        .map((w) => w.toLowerCase().replace(/[^a-z']/g, ""))
    );
    for (const w of tokens(en)) {
      if (names.has(w)) continue;
      const l = levelOf(w);
      if (!l) unknown++;
      else if (levelIndex(l) > levelIndex(level)) level = l;
    }
    if (unknown > 1 || levelIndex(level) > levelIndex(maxLevel)) continue;
    if (!byLevel.has(level)) byLevel.set(level, []);
    const list = byLevel.get(level)!;
    if (list.length >= MAX_PER_LEVEL) continue;
    seen.add(key);
    list.push({ en, fa, level });
  }

  const rows: ExerciseRow[] = [];
  for (const level of LEVELS) {
    const list = (byLevel.get(level) ?? []).sort(
      (a, b) => words(a.en).length - words(b.en).length
    );
    chunk(list, PER_LESSON).forEach((lessonPairs, li) => {
      lessonPairs.forEach((p, i) => {
        // alternate: English → Persian, Persian → English
        const toPersian = i % 2 === 0;
        const answer = toPersian ? p.fa : p.en;
        const answerWords = new Set(words(answer));
        const decoys = lessonPairs
          .filter((o) => o !== p)
          .flatMap((o) => words(toPersian ? o.fa : o.en))
          .filter((w) => !answerWords.has(w));
        rows.push({
          course,
          level,
          unit: "Sätze übersetzen",
          unit_description: "ترجمه جمله‌ها با کاشی‌های واژه",
          unit_icon: "💬",
          lesson: `${li + 1}. ${lessonPairs[0].en}`,
          type: "TRANSLATE",
          question: toPersian ? p.en : p.fa,
          answer,
          wrong: [...new Set(decoys)].slice(0, 3),
          explanation_fa: `«${p.en}» = «${p.fa}» (Tatoeba, CC BY 2.0 FR)`,
        });
      });
    });
  }
  return rows;
};

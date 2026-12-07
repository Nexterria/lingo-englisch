/**
 * Downloads open learning data and turns it into lesson CSV files in
 * content/generated/. Afterwards `pnpm db:seed` loads them together with
 * your own content/lessons.csv.
 *
 * Usage:
 *   pnpm content:import                 use cached downloads if present
 *   pnpm content:import --refresh       download everything again
 *   pnpm content:import --max-level B2  only up to this level (default C1)
 *
 * Sources and licenses: content/SOURCES.md and the "Quellen" page in the app.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

import {
  buildCollocationRows,
  buildIdiomRows,
  buildPhrasalVerbRows,
  buildVerbRows,
} from "./englishcue";
import { buildGlossary } from "./glossary";
import { buildVocabularyRows, loadWords } from "./openjam";
import { buildTranslationRows } from "./tatoeba";
import { LEVELS, writeRows, type ExerciseRow } from "./rows";

const COURSE = "Englisch";
const OUT = path.join(process.cwd(), "content", "generated");

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const main = async () => {
  const refresh = process.argv.includes("--refresh");
  const maxLevel = (arg("max-level") ?? "C1").toUpperCase();
  if (!LEVELS.includes(maxLevel as (typeof LEVELS)[number]))
    throw new Error(`--max-level must be one of ${LEVELS.join(", ")}`);

  mkdirSync(OUT, { recursive: true });

  const jobs: [string, () => Promise<ExerciseRow[]>][] = [
    [
      "vocabulary.csv",
      async () => {
        const words = await loadWords(maxLevel, refresh);
        writeFileSync(path.join(OUT, "words.json"), JSON.stringify(words));
        console.log(`  words.json: ${words.length} words for the dictionary`);
        return buildVocabularyRows(words, {
          course: COURSE,
          wordsPerLesson: 6,
          maxWordsPerTopic: Number(arg("max-words-per-topic") ?? 60),
        });
      },
    ],
    ["irregular-verbs.csv", () => buildVerbRows(COURSE, maxLevel, refresh)],
    [
      "phrasal-verbs.csv",
      () => buildPhrasalVerbRows(COURSE, maxLevel, refresh),
    ],
    ["idioms.csv", () => buildIdiomRows(COURSE, maxLevel, refresh)],
    ["collocations.csv", () => buildCollocationRows(COURSE, maxLevel, refresh)],
    [
      "translations.csv",
      async () =>
        buildTranslationRows(COURSE, maxLevel, (w) => levelByWord.get(w)),
    ],
  ];

  let failed = 0;

  // CEFR level per word (also for forms like "went"), for the sentences
  const levelByWord = new Map<string, string>();

  try {
    const glossary = await buildGlossary(refresh);
    for (const e of glossary.entries)
      if (e.kind === "word" && e.level) levelByWord.set(e.term, e.level);
    for (const f of glossary.forms) {
      const l = levelByWord.get(f.term);
      if (l && !levelByWord.has(f.form)) levelByWord.set(f.form, l);
    }
    writeFileSync(path.join(OUT, "glossary.json"), JSON.stringify(glossary));
    console.log(
      `✓ glossary.json: ${glossary.entries.length} words and phrases, ${glossary.forms.length} word forms`
    );
  } catch (error) {
    failed++;
    console.warn(
      `✗ glossary.json: skipped (${error instanceof Error ? error.message : error})`
    );
  }

  for (const [file, build] of jobs) {
    try {
      const rows = await build();
      writeRows(path.join(OUT, file), rows);
      console.log(`✓ ${file}: ${rows.length} exercises`);
    } catch (error) {
      failed++;
      console.warn(
        `✗ ${file}: skipped (${error instanceof Error ? error.message : error})`
      );
    }
  }

  console.log(
    failed
      ? `Done with ${failed} skipped source(s). Existing files were kept.`
      : "Done. Now run: pnpm db:seed"
  );
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

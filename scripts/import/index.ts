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
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import {
  buildCollocationRows,
  buildIdiomRows,
  buildPhrasalVerbRows,
  buildVerbRows,
} from "./englishcue";
import { buildGlossary, type GlossaryEntry } from "./glossary";
import {
  checkSentence,
  practiceSentence,
  withPhrase,
  type Lexicon,
} from "./known-words";
import { loadExcludedWords } from "./meanings";
import { buildVocabularyLessons, loadWords } from "./openjam";
import { loadOwnLessons } from "./own-lessons";
import { aiPairs, readAiSentences } from "./ai-sentences";
import { loadSentencePairs } from "./tatoeba";
import {
  flattenLessons,
  levelIndex,
  LEVELS,
  MAX_WORDS_PER_TOPIC,
  WORDS_PER_LESSON,
  writeRows,
  type ExerciseRow,
  type MixedLesson,
  type Part,
} from "./rows";
import {
  buildCefrjGrammarRows,
  parseGrammarCsv,
  serializeGrammarCsv,
} from "../../lib/grammar-content";

const COURSE = "Englisch";
const OUT = path.join(process.cwd(), "content", "generated");
const GRAMMAR_CSV = path.join(process.cwd(), "content", "grammar.csv");
const GRAMMAR_OUT = path.join(OUT, "grammar.csv");
const CEFRJ_GRAMMAR_PROFILE = path.join(
  process.cwd(),
  "content",
  "sources",
  "cefrj",
  "cefrj-grammar-profile-20180315.csv"
);
const CEFRJ_GRAMMAR_OUT = path.join(OUT, "grammar-cefrj.csv");

// Older versions wrote one file per topic; their exercises are now part of
// the mixed lessons, so the old files must not be loaded any more.
const OLD_FILES = [
  "irregular-verbs.csv",
  "phrasal-verbs.csv",
  "idioms.csv",
  "collocations.csv",
  "translations.csv",
];

/** At most this many phrases move from an earlier lesson into one lesson. */
const MAX_MOVED = 2;

/** The verb or phrase an extra exercise is about. */
const groupOf = (row: ExerciseRow) =>
  row.question.match(/„([^“]+)“/)?.[1] ?? row.answer;

/**
 * Spreads extra exercises (irregular verbs, phrasal verbs, idioms,
 * collocations) evenly over the mixed lessons of the same level, a few
 * per lesson; the exercises of one phrase or verb stay together.
 *
 * A gap text needs a lesson in which its other words are known: the first
 * such lesson from the planned one on. If there is none in the level, only
 * the gap text is left out.
 */
const spreadExtras = (
  lessons: MixedLesson[],
  extras: ExerciseRow[],
  partOf: (row: ExerciseRow) => Part,
  lexicon: Lexicon
) => {
  const groups = new Map<string, ExerciseRow[]>();
  for (const row of extras) {
    // one group per item: the exercises of one phrase (same answer word)
    const key = `${row.level}::${row.unit}::${row.lesson}::${groupOf(row)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  const byLevel = new Map<string, ExerciseRow[][]>();
  for (const rows of groups.values()) {
    // nearest level that has lessons, not above the exercise's level
    const level = [...LEVELS]
      .slice(0, levelIndex(rows[0].level) + 1)
      .reverse()
      .find((l) => lessons.some((lesson) => lesson.level === l));
    if (!level) continue;
    if (!byLevel.has(level)) byLevel.set(level, []);
    byLevel.get(level)!.push(rows);
  }
  for (const [level, list] of byLevel) {
    // the lessons with the basic words stay short
    const targets = lessons.filter((l) => l.level === level && !l.basics);
    const moved = new Map<MixedLesson, number>();
    list.forEach((rows, k) => {
      const planned = Math.floor((k * targets.length) / list.length);
      const fits = (lesson: MixedLesson) =>
        rows.every((row) => {
          const sentence = practiceSentence(row);
          return (
            !sentence ||
            checkSentence(
              sentence,
              level,
              withPhrase(lesson.vocabulary, groupOf(row)),
              lexicon
            ).ok
          );
        });
      const target = targets
        .slice(planned)
        .find(
          (l, d) => (d === 0 || (moved.get(l) ?? 0) < MAX_MOVED) && fits(l)
        );
      if (target && target !== targets[planned])
        moved.set(target, (moved.get(target) ?? 0) + 1);
      const lesson = target ?? targets[planned];
      for (const row of rows) {
        if (!target && practiceSentence(row)) continue;
        lesson.parts[partOf(row)].push({
          ...row,
          ...lesson.unit,
          lesson: lesson.lesson,
          source: "englishcue",
          original_id: `englishcue:${groupOf(row)}`,
        });
      }
    });
  }
};

const gapOrWord = (row: ExerciseRow): Part =>
  row.question.includes("___") ? "gap" : "vocabulary";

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

  let failed = 0;

  // CEFR level per word (also for forms like "went"), for the sentences
  const levelByWord = new Map<string, string>();
  const lexicon: Lexicon = { dictionary: new Set(), headwords: new Set() };

  try {
    const glossary = await buildGlossary(refresh);
    const excluded = loadExcludedWords();
    glossary.entries = glossary.entries.filter(
      (e) => excluded.get(e.term) !== "all"
    );
    glossary.forms = glossary.forms.filter(
      (f) => excluded.get(f.term) !== "all"
    );
    for (const e of glossary.entries)
      if (e.kind === "word" && e.level) levelByWord.set(e.term, e.level);
    for (const f of glossary.forms) {
      const l = levelByWord.get(f.term);
      if (l && !levelByWord.has(f.form)) levelByWord.set(f.form, l);
    }
    for (const e of glossary.entries) lexicon.dictionary.add(e.term);
    for (const f of glossary.forms) lexicon.dictionary.add(f.form);
    writeFileSync(path.join(OUT, "glossary.json"), JSON.stringify(glossary));
    console.log(
      `[ok] glossary.json: ${glossary.entries.length} words and phrases, ${glossary.forms.length} word forms`
    );
  } catch (error) {
    failed++;
    console.warn(
      `[skip] glossary.json: skipped (${error instanceof Error ? error.message : error})`
    );
  }

  try {
    let manualRows = 0;
    if (existsSync(GRAMMAR_CSV)) {
      const parsed = parseGrammarCsv(readFileSync(GRAMMAR_CSV, "utf8"));
      manualRows = parsed.length;
      writeFileSync(
        GRAMMAR_OUT,
        serializeGrammarCsv(parsed.map(({ record }) => record))
      );
    } else if (existsSync(GRAMMAR_OUT)) {
      rmSync(GRAMMAR_OUT);
    }

    let cefrRows = 0;
    if (existsSync(CEFRJ_GRAMMAR_PROFILE)) {
      const rows = buildCefrjGrammarRows(
        readFileSync(CEFRJ_GRAMMAR_PROFILE, "utf8")
      );
      cefrRows = rows.length;
      writeFileSync(CEFRJ_GRAMMAR_OUT, serializeGrammarCsv(rows));
    } else if (existsSync(CEFRJ_GRAMMAR_OUT)) {
      rmSync(CEFRJ_GRAMMAR_OUT);
    }

    if (manualRows || cefrRows)
      console.log(
        `[ok] grammar.csv: ${manualRows} eigene Zeilen, ${cefrRows} CEFR-J Themen`
      );
    else console.log("  grammar.csv: keine Grammatikdatei gefunden");
  } catch (error) {
    failed++;
    console.warn(
      `[skip] grammar.csv: skipped (${error instanceof Error ? error.message : error})`
    );
  }

  // Mixed lessons: every lesson has new words, grammar, a gap text,
  // translation and spelling.
  try {
    const allWords = await loadWords(maxLevel, refresh);
    const hidden = loadExcludedWords();
    // names and abbreviations are in neither the dictionary nor the lessons
    const words = allWords.filter(
      (w) => hidden.get(w.english.toLowerCase()) !== "all"
    );
    for (const w of words) lexicon.headwords.add(w.english);
    writeFileSync(path.join(OUT, "words.json"), JSON.stringify(words));
    console.log(`  words.json: ${words.length} words for the dictionary`);
    const fromWiktionary = words.filter(
      (w) => w.meaningSource === "wiktionary"
    ).length;
    const fromOverrides = words.filter(
      (w) => w.meaningSource === "override"
    ).length;
    console.log(
      `  meanings: ${fromOverrides} from content/meaning-overrides.csv, ${fromWiktionary} from Wiktionary, ${words.filter((w) => w.exampleTranslationFa).length} example sentences translated`
    );

    // Hover hints show the most common meaning first, like the lessons.
    const glossaryFile = path.join(OUT, "glossary.json");
    if (existsSync(glossaryFile)) {
      const glossary = JSON.parse(readFileSync(glossaryFile, "utf8")) as {
        entries: GlossaryEntry[];
      };
      const byTerm = new Map(words.map((w) => [w.english.toLowerCase(), w]));
      for (const e of glossary.entries) {
        const w = e.kind === "word" ? byTerm.get(e.term) : undefined;
        if (w?.meaningSource === "override") {
          e.partOfSpeech = w.partOfSpeech;
          e.meaningEn = w.definitionEn || null;
          if (!w.definitionEn) e.synonyms = [];
        }
        if (w)
          e.meaningsFa =
            w.meaningSource === "override"
              ? // corrected by hand: the old meanings were the mistake
                [w.meaningFa]
              : [
                  ...new Set([
                    w.meaningFa,
                    ...w.otherMeaningsFa,
                    ...e.meaningsFa,
                  ]),
                ].slice(0, 5);
      }
      writeFileSync(glossaryFile, JSON.stringify(glossary));
    }

    const sentences = loadSentencePairs(maxLevel, (w) => levelByWord.get(w));
    console.log(
      sentences.length
        ? `  Tatoeba: ${sentences.length} sentence pairs for translations`
        : "  Tatoeba: no file (see scripts/import/tatoeba.ts)"
    );
    const aiSentences = aiPairs(readAiSentences());
    console.log(
      `  AI sentences: ${aiSentences.length} in content/data/ai-sentences.json`
    );

    const lessons = buildVocabularyLessons(allWords, {
      course: COURSE,
      wordsPerLesson: WORDS_PER_LESSON,
      maxWordsPerTopic: Number(
        arg("max-words-per-topic") ?? MAX_WORDS_PER_TOPIC
      ),
      lexicon,
      ownLessons: loadOwnLessons(),
      sentences,
      aiSentences,
    });

    const vocabVerbs = new Set(
      words.filter((w) => w.partOfSpeech === "verb").map((w) => w.english)
    );
    const extras: [
      string,
      () => Promise<ExerciseRow[]>,
      (r: ExerciseRow) => Part,
    ][] = [
      [
        "irregular verbs",
        // verbs of the vocabulary already get their forms in the lessons
        async () =>
          (await buildVerbRows(COURSE, maxLevel, refresh)).filter(
            (row) => !vocabVerbs.has(groupOf(row))
          ),
        () => "grammar",
      ],
      [
        "phrasal verbs",
        () => buildPhrasalVerbRows(COURSE, maxLevel, refresh),
        gapOrWord,
      ],
      ["idioms", () => buildIdiomRows(COURSE, maxLevel, refresh), gapOrWord],
      [
        "collocations",
        () => buildCollocationRows(COURSE, maxLevel, refresh),
        gapOrWord,
      ],
    ];
    for (const [name, build, partOf] of extras) {
      try {
        const rows = await build();
        spreadExtras(lessons, rows, partOf, lexicon);
        console.log(`  ${name}: ${rows.length} exercises added to the lessons`);
      } catch (error) {
        console.warn(
          `  ${name}: skipped (${error instanceof Error ? error.message : error})`
        );
      }
    }

    const rows = flattenLessons(lessons);
    writeRows(path.join(OUT, "vocabulary.csv"), rows);
    for (const file of OLD_FILES)
      if (existsSync(path.join(OUT, file))) rmSync(path.join(OUT, file));
    const complete = lessons.filter((l) =>
      Object.values(l.parts).every((p) => p.length > 0)
    ).length;
    console.log(
      `[ok] vocabulary.csv: ${rows.length} exercises in ${lessons.length} lessons (${complete} with all 5 parts)`
    );
  } catch (error) {
    failed++;
    console.warn(
      `[skip] vocabulary.csv: skipped (${error instanceof Error ? error.message : error})`
    );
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

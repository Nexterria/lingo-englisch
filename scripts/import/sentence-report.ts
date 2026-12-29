/**
 * Checks the practice sentences of all lessons (sentence building,
 * translation, gap text) against the words the learner knows by then, and
 * counts them by source. Reads the files of `pnpm content:import`, changes
 * nothing.
 *
 * Usage:
 *   pnpm content:report                 5 examples per level
 *   pnpm content:report --examples 20
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  checkSentence,
  lessonVocabularies,
  practiceSentence,
  withPhrase,
  type LessonWord,
  type Lexicon,
  type SentenceCheck,
} from "./known-words";
import {
  groupLessons,
  loadOwnLessons,
  readRows,
  type Row,
} from "./own-lessons";
import { levelIndex, LEVELS } from "./rows";

const OUT = path.join(process.cwd(), "content", "generated");

export type SentenceResult = SentenceCheck & {
  level: string;
  /** number of the lesson in the course */
  lesson: number;
  type: string;
  kind: string;
  source: string;
  sentence: string;
};

const kindOf = (row: Row) => {
  if (row.type === "ORDER") return "Satzbau";
  if (row.type === "TRANSLATE") return "Übersetzen";
  if (row.source === "englishcue") return "Lücke: Phrasen";
  if (row.source === "lingo-grammar") return "Lücke: Grammatik";
  return "Lücke: Wörter";
};

/** Checks every sentence in the generated files (see also the test). */
export const checkGenerated = (dir = OUT): SentenceResult[] => {
  const words = JSON.parse(
    readFileSync(path.join(dir, "words.json"), "utf8")
  ) as LessonWord[];
  const glossary = JSON.parse(
    readFileSync(path.join(dir, "glossary.json"), "utf8")
  ) as { entries: { term: string }[]; forms: { form: string }[] };
  const lexicon: Lexicon = {
    dictionary: new Set([
      ...glossary.entries.map((e) => e.term),
      ...glossary.forms.map((f) => f.form),
    ]),
    headwords: new Set(words.map((w) => w.english)),
  };
  const byEnglish = new Map(words.map((w) => [w.english, w]));

  // same order as the seed: by level, own lessons first
  const lessons = [
    ...loadOwnLessons(),
    ...groupLessons(readRows(path.join(dir, "vocabulary.csv")), ([row]) =>
      row.lesson
        .replace(/^\d+\. /, "")
        .split(", ")
        .map((english) => byEnglish.get(english) ?? { english, forms: [] })
    ),
  ].sort((a, b) => levelIndex(a.level) - levelIndex(b.level));
  const vocabularies = lessonVocabularies(lessons);

  return lessons.flatMap((lesson, i) =>
    lesson.rows.flatMap((row) => {
      const sentence = practiceSentence(row);
      if (!sentence) return [];
      const phrase = row.original_id?.match(/^englishcue:(.+)/)?.[1];
      return {
        ...checkSentence(
          sentence,
          lesson.level,
          phrase ? withPhrase(vocabularies[i], phrase) : vocabularies[i],
          lexicon
        ),
        level: lesson.level,
        lesson: i,
        type: row.type,
        kind: kindOf(row),
        source: row.source || "own",
        sentence,
      };
    })
  );
};

const main = () => {
  if (!existsSync(path.join(OUT, "vocabulary.csv")))
    throw new Error("Run pnpm content:import first (vocabulary.csv missing).");
  const results = checkGenerated();

  const count = (list: SentenceResult[]) => ({
    Sätze: list.length,
    "in Ordnung": list.filter((r) => r.ok).length,
    "unbekannte Wörter": list.filter((r) => r.unknown.length > 0).length,
    "zu lang": list.filter((r) => r.tooLong).length,
    "kein neues Wort": list.filter((r) => r.noNewWord).length,
    "zu schwere Grammatik": list.filter((r) => r.hardGrammar).length,
  });
  const levels = LEVELS.filter((l) => results.some((r) => r.level === l));
  const table: Record<string, ReturnType<typeof count>> = {};
  for (const level of levels)
    for (const kind of [...new Set(results.map((r) => r.kind))].sort()) {
      const list = results.filter((r) => r.level === level && r.kind === kind);
      if (list.length) table[`${level} ${kind}`] = count(list);
    }
  table["Alle"] = count(results);
  console.table(table);

  console.log("\nSätze je Quelle:");
  const sources = [...new Set(results.map((r) => r.source))].sort();
  console.table(
    Object.fromEntries(
      levels.map((level) => [
        level,
        Object.fromEntries(
          sources.map((source) => [
            source,
            results.filter((r) => r.level === level && r.source === source)
              .length,
          ])
        ),
      ])
    )
  );

  const i = process.argv.indexOf("--examples");
  const examples = i >= 0 ? Number(process.argv[i + 1]) : 5;
  for (const level of levels) {
    const all = results.filter((r) => r.level === level);
    const failed = all.filter((r) => !r.ok);
    // the failed ones if there are any, spread over the whole level
    const shown = failed.length ? failed : all;
    console.log(
      `\n${level}: ${failed.length ? `${failed.length} fallen durch` : "alle in Ordnung"}, Beispiele:`
    );
    for (let k = 0; k < Math.min(examples, shown.length); k++) {
      const r = shown[Math.floor(((k + 0.5) * shown.length) / examples)];
      const reasons = [
        r.unknown.length ? `unbekannt: ${r.unknown.join(", ")}` : "",
        r.tooLong ? "zu lang" : "",
        r.noNewWord ? "kein neues Wort" : "",
        r.hardGrammar ? "zu schwere Grammatik" : "",
      ].filter(Boolean);
      console.log(
        `  [${r.kind}, ${r.source}] ${r.sentence}${reasons.length ? ` (${reasons.join("; ")})` : ""}`
      );
    }
  }
};

if (process.argv[1]?.endsWith("sentence-report.ts")) main();

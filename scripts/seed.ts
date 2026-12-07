/**
 * Loads the learning content into the database:
 *   content/lessons.csv        your own lessons (always first)
 *   content/generated/*.csv    lessons created by `pnpm content:import`
 *   content/generated/words.json  dictionary for the "Wörter" page
 *
 * Usage:  pnpm db:seed               (the files above)
 *         pnpm db:seed my-file.csv   (only this CSV, same columns)
 *
 * WARNING: deletes all courses AND the learner's progress, then inserts the
 * content again.
 *
 * Columns (one row = one exercise):
 *   course, level, unit, unit_description, unit_icon (optional), lesson,
 *   type, question, answer, wrong_1, wrong_2, wrong_3, explanation_fa
 *
 * - level: A1, A2, B1, B2, C1 or C2
 * - type:  SELECT (question + English answers) or
 *          ASSIST (English sentence + its meaning as answers)
 * - answer / wrong_*: text, optionally with a picture and audio:
 *   "apple|/img/apple.svg", "apple|emoji:🍎" or "apple|emoji:🍎|https://…/apple.mp3"
 * - Rows keep their order: units, lessons and exercises appear as in the file.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "../db/schema";
import { CHALLENGE_TYPES } from "../lib/challenge-types";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const TYPES = CHALLENGE_TYPES;

type Row = {
  course: string;
  level: string;
  unit: string;
  unit_description: string;
  unit_icon?: string;
  lesson: string;
  type: string;
  question: string;
  answer: string;
  wrong_1?: string;
  wrong_2?: string;
  wrong_3?: string;
  explanation_fa?: string;
};

type Option = {
  text: string;
  imageSrc: string | null;
  audioSrc: string | null;
  correct: boolean;
  position: number;
};
type Challenge = {
  type: (typeof TYPES)[number];
  question: string;
  explanation: string | null;
  options: Option[];
};
type Lesson = { title: string; challenges: Challenge[] };
type Unit = {
  title: string;
  description: string;
  level: string;
  icon: string | null;
  lessons: Map<string, Lesson>;
};
type Course = { title: string; units: Map<string, Unit> };

const parseOption = (cell: string, correct: boolean, position = -1): Option => {
  const [text, image, audio] = cell.split("|").map((part) => part.trim());
  return {
    text,
    imageSrc: image || null,
    audioSrc: audio || null,
    correct,
    position,
  };
};

/** Same order on every run, but the correct answer is not always first. */
const shuffle = <T>(items: T[], seed: string) =>
  items
    .map((item, i) => ({
      item,
      key: createHash("sha1").update(`${seed}#${i}`).digest("hex"),
    }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ item }) => item);

const readCourses = (files: string[], audioByWord: Map<string, string>) => {
  const courses = new Map<string, Course>();
  for (const file of files) readFile(file, courses, audioByWord);
  return [...courses.values()];
};

const readFile = (
  file: string,
  courses: Map<string, Course>,
  audioByWord: Map<string, string>
) => {
  // Excel and editors mix Windows (CRLF) and Unix (LF) line endings.
  const rows = parse(readFileSync(file, "utf8").replace(/\r\n?/g, "\n"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  }) as Row[];

  rows.forEach((row, index) => {
    const line = index + 2; // header is line 1
    const fail = (msg: string) => {
      throw new Error(`${path.basename(file)}, line ${line}: ${msg}`);
    };

    for (const key of [
      "course",
      "level",
      "unit",
      "lesson",
      "type",
      "question",
      "answer",
    ] as const)
      if (!row[key]) fail(`column "${key}" is empty.`);

    const level = row.level.toUpperCase();
    if (!LEVELS.includes(level as (typeof LEVELS)[number]))
      fail(`level must be one of ${LEVELS.join(", ")}.`);

    const type = row.type.toUpperCase() as Challenge["type"];
    if (!TYPES.includes(type)) fail(`type must be one of ${TYPES.join(", ")}.`);

    const wrong = [row.wrong_1, row.wrong_2, row.wrong_3].filter(
      (cell): cell is string => !!cell
    );
    if (["SELECT", "ASSIST", "LISTEN"].includes(type) && wrong.length === 0)
      fail("at least one wrong answer (wrong_1) is needed.");

    let options: Option[];
    if (type === "ORDER" || type === "TRANSLATE") {
      // Tiles without end punctuation, so "station?" does not give itself
      // away (punctuation is ignored when checking anyway).
      const strip = (token: string) =>
        token.replace(/^[«"“(]+|[.,!?؟،؛:»"”)]+$/g, "");
      const tokens = row.answer.split(/\s+/).map(strip).filter(Boolean);
      if (tokens.length < 2)
        fail(`${type} answer must contain at least two words.`);
      const decoys = [
        ...new Set(wrong.flatMap((cell) => cell.split(/\s+/).map(strip))),
      ].filter((token) => token && !tokens.includes(token));
      options = [
        ...tokens.map((token, position) => parseOption(token, true, position)),
        ...decoys.map((token) => parseOption(token, false)),
      ];
    } else if (type === "TYPE" || type === "LISTEN_TYPE") {
      options = row.answer
        .split("|")
        .map((answer) => answer.trim())
        .filter(Boolean)
        .map((answer) => {
          const option = parseOption(answer, true);
          if (type === "LISTEN_TYPE" && !option.audioSrc)
            option.audioSrc =
              audioByWord.get(option.text.toLowerCase()) ?? null;
          return option;
        });
      if (options.length === 0) fail("at least one correct answer is needed.");
    } else if (type === "MATCH") {
      const pairs = row.answer.split(";").map((pair) => pair.trim());
      if (pairs.length < 4 || pairs.length > 5)
        fail("MATCH answer must contain 4 or 5 pairs separated by semicolons.");
      options = pairs.map((pair) => {
        const separator = pair.indexOf("=");
        const english = pair.slice(0, separator).trim();
        const persian = pair.slice(separator + 1).trim();
        if (separator <= 0 || !english || !persian)
          fail(`invalid MATCH pair "${pair}", expected en=fa.`);
        return parseOption(`${english}=${persian}`, true);
      });
    } else {
      const correctOption = parseOption(row.answer, true);
      if (type === "LISTEN" && !correctOption.audioSrc)
        correctOption.audioSrc =
          audioByWord.get(correctOption.text.toLowerCase()) ?? null;
      options = [
        correctOption,
        ...wrong.map((w) => {
          const option = parseOption(w, false);
          if (type === "LISTEN" && !option.audioSrc)
            option.audioSrc =
              audioByWord.get(option.text.toLowerCase()) ?? null;
          return option;
        }),
      ];
    }

    if (!courses.has(row.course))
      courses.set(row.course, { title: row.course, units: new Map() });
    const course = courses.get(row.course)!;

    const unitKey = `${level}::${row.unit}`;
    if (!course.units.has(unitKey))
      course.units.set(unitKey, {
        title: row.unit,
        description: row.unit_description || "",
        level,
        icon: row.unit_icon || null,
        lessons: new Map(),
      });
    const unit = course.units.get(unitKey)!;

    if (!unit.lessons.has(row.lesson))
      unit.lessons.set(row.lesson, { title: row.lesson, challenges: [] });

    unit.lessons.get(row.lesson)!.challenges.push({
      type,
      question: row.question,
      explanation: row.explanation_fa || null,
      options: shuffle(options, row.question),
    });
  });
};

type WordEntry = {
  english: string;
  level: string;
  category: string;
  partOfSpeech: string;
  ipa: string | null;
  audioUrl: string | null;
  meaningFa: string;
  definitionEn: string;
  exampleEn: string | null;
  exampleFa: string | null;
  emoji: string | null;
};

type TipRow = {
  level: string;
  unit: string;
  title_fa: string;
  body_fa: string;
  example_en: string;
  example_fa: string;
};

const readTips = (file: string) => {
  const records = parse(readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    info: true,
  }) as { record: TipRow; info: { lines: number } }[];

  let line = 2;
  records.forEach(({ record: row, info }) => {
    const fail = (message: string) => {
      throw new Error(`${path.basename(file)}, line ${line}: ${message}`);
    };
    for (const key of [
      "level",
      "unit",
      "title_fa",
      "body_fa",
      "example_en",
      "example_fa",
    ] as const)
      if (!row[key]) fail(`column "${key}" is empty.`);
    if (!LEVELS.includes(row.level.toUpperCase() as (typeof LEVELS)[number]))
      fail(`level must be one of ${LEVELS.join(", ")}.`);
    line = info.lines + 1;
  });

  return records.map(({ record }) => record);
};

const main = async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");

  const generatedDir = path.resolve("content/generated");
  const files = process.argv[2]
    ? [path.resolve(process.argv[2])]
    : [
        path.resolve("content/lessons.csv"),
        ...(existsSync(generatedDir)
          ? readdirSync(generatedDir)
              .filter((f) => f.endsWith(".csv"))
              .sort()
              .map((f) => path.join(generatedDir, f))
          : []),
      ];
  const wordsFile = path.join(generatedDir, "words.json");
  const wordEntries =
    existsSync(wordsFile) && existsSync(generatedDir)
      ? (JSON.parse(readFileSync(wordsFile, "utf8")) as WordEntry[])
      : [];
  const audioByWord = new Map(
    wordEntries
      .filter(
        (word): word is WordEntry & { audioUrl: string } => !!word.audioUrl
      )
      .map((word) => [word.english.toLowerCase(), word.audioUrl])
  );
  const courses = readCourses(files, audioByWord);
  const tipsFile = path.resolve("content/tips.csv");
  const tips = existsSync(tipsFile) ? readTips(tipsFile) : [];

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  console.log(
    `Seeding database from ${files.map((f) => path.relative(process.cwd(), f)).join(", ")} …`
  );

  // Deleting courses cascades to units, lessons, exercises, options and progress.
  await db.delete(schema.userProgress);
  await db.delete(schema.courses);

  let exercises = 0;

  for (const course of courses) {
    const [c] = await db
      .insert(schema.courses)
      .values({ title: course.title, imageSrc: "/en.svg" })
      .returning();

    // Units are sorted by level (A1 → C2), keeping the file order within a level.
    const units = [...course.units.values()].sort(
      (a, b) =>
        LEVELS.indexOf(a.level as (typeof LEVELS)[number]) -
        LEVELS.indexOf(b.level as (typeof LEVELS)[number])
    );

    for (const [ui, unit] of units.entries()) {
      const [u] = await db
        .insert(schema.units)
        .values({
          courseId: c.id,
          title: unit.title,
          description: unit.description,
          level: unit.level,
          icon: unit.icon,
          order: ui + 1,
        })
        .returning();

      for (const [li, lesson] of [...unit.lessons.values()].entries()) {
        const [l] = await db
          .insert(schema.lessons)
          .values({ unitId: u.id, title: lesson.title, order: li + 1 })
          .returning();

        // one insert for all exercises of the lesson, one for all their options
        const inserted = await db
          .insert(schema.challenges)
          .values(
            lesson.challenges.map((challenge, ci) => ({
              lessonId: l.id,
              type: challenge.type,
              question: challenge.question,
              explanation: challenge.explanation,
              order: ci + 1,
            }))
          )
          .returning({
            id: schema.challenges.id,
            order: schema.challenges.order,
          });

        const idByOrder = new Map(inserted.map((c) => [c.order, c.id]));
        await db.insert(schema.challengeOptions).values(
          lesson.challenges.flatMap((challenge, ci) =>
            challenge.options.map((o) => ({
              challengeId: idByOrder.get(ci + 1)!,
              text: o.text,
              correct: o.correct,
              imageSrc: o.imageSrc,
              audioSrc: o.audioSrc,
              position: o.position,
            }))
          )
        );
        exercises += lesson.challenges.length;
      }
    }
  }

  await db.delete(schema.unitTips);
  if (tips.length > 0) {
    await db.insert(schema.unitTips).values(
      tips.map((tip) => ({
        level: tip.level.toUpperCase(),
        unitName: tip.unit,
        titleFa: tip.title_fa,
        bodyFa: tip.body_fa,
        exampleEn: tip.example_en,
        exampleFa: tip.example_fa,
      }))
    );
  }

  // Dictionary for the "Wörter" page
  await db.delete(schema.words);
  let wordCount = 0;
  if (!process.argv[2] && wordEntries.length > 0) {
    for (let i = 0; i < wordEntries.length; i += 500) {
      await db
        .insert(schema.words)
        .values(
          wordEntries.slice(i, i + 500).map((w) => ({
            english: w.english,
            level: w.level,
            category: w.category,
            partOfSpeech: w.partOfSpeech,
            ipa: w.ipa,
            audioUrl: w.audioUrl,
            meaningFa: w.meaningFa,
            definitionEn: w.definitionEn,
            exampleEn: w.exampleEn,
            exampleFa: w.exampleFa,
            emoji: w.emoji,
            source: "openjam",
          }))
        )
        .onConflictDoNothing();
    }
    wordCount = wordEntries.length;
  }

  // Glossary for the word hints (tap or hover a word in a lesson)
  const glossaryFile = path.join(generatedDir, "glossary.json");
  let glossaryCount = 0;
  if (!process.argv[2] && existsSync(glossaryFile)) {
    const glossary = JSON.parse(readFileSync(glossaryFile, "utf8")) as {
      entries: (typeof schema.glossary.$inferInsert)[];
      forms: (typeof schema.glossaryForms.$inferInsert)[];
    };
    await db.delete(schema.glossaryForms);
    await db.delete(schema.glossary);
    for (let i = 0; i < glossary.entries.length; i += 1000)
      await db
        .insert(schema.glossary)
        .values(glossary.entries.slice(i, i + 1000))
        .onConflictDoNothing();
    for (let i = 0; i < glossary.forms.length; i += 2000)
      await db
        .insert(schema.glossaryForms)
        .values(glossary.forms.slice(i, i + 2000))
        .onConflictDoNothing();
    glossaryCount = glossary.entries.length;
  }

  console.log(
    `Done: ${courses.length} course(s), ${exercises} exercises, ${wordCount} dictionary words, ${glossaryCount} glossary entries, ${tips.length} tips.`
  );
  await pool.end();
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

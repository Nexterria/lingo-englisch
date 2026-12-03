/**
 * Loads the learning content from content/lessons.csv into the database.
 *
 * Usage:  pnpm db:seed               (uses content/lessons.csv)
 *         pnpm db:seed my-file.csv   (any other CSV with the same columns)
 *
 * WARNING: deletes all courses AND the learner's progress, then inserts the
 * content again.
 *
 * Columns (one row = one exercise):
 *   course, level, unit, unit_description, lesson, type, question,
 *   answer, wrong_1, wrong_2, wrong_3, explanation_fa
 *
 * - level: A1, A2, B1, B2, C1 or C2
 * - type:  SELECT (question + English answers) or
 *          ASSIST (English sentence + its meaning as answers)
 * - answer / wrong_*: text, optionally with a picture: "apple|/img/apple.svg"
 * - Rows keep their order: units, lessons and exercises appear as in the file.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "../db/schema";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const TYPES = ["SELECT", "ASSIST"] as const;

type Row = {
  course: string;
  level: string;
  unit: string;
  unit_description: string;
  lesson: string;
  type: string;
  question: string;
  answer: string;
  wrong_1?: string;
  wrong_2?: string;
  wrong_3?: string;
  explanation_fa?: string;
};

type Option = { text: string; imageSrc: string | null; correct: boolean };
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
  lessons: Map<string, Lesson>;
};
type Course = { title: string; units: Map<string, Unit> };

const parseOption = (cell: string, correct: boolean): Option => {
  const [text, image] = cell.split("|").map((part) => part.trim());
  return { text, imageSrc: image || null, correct };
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

const readCourses = (file: string) => {
  const rows = parse(readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  }) as Row[];

  const courses = new Map<string, Course>();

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
    if (!TYPES.includes(type)) fail(`type must be SELECT or ASSIST.`);

    const wrong = [row.wrong_1, row.wrong_2, row.wrong_3].filter(
      (cell): cell is string => !!cell
    );
    if (wrong.length === 0)
      fail("at least one wrong answer (wrong_1) is needed.");

    if (!courses.has(row.course))
      courses.set(row.course, { title: row.course, units: new Map() });
    const course = courses.get(row.course)!;

    const unitKey = `${level}::${row.unit}`;
    if (!course.units.has(unitKey))
      course.units.set(unitKey, {
        title: row.unit,
        description: row.unit_description || "",
        level,
        lessons: new Map(),
      });
    const unit = course.units.get(unitKey)!;

    if (!unit.lessons.has(row.lesson))
      unit.lessons.set(row.lesson, { title: row.lesson, challenges: [] });

    unit.lessons.get(row.lesson)!.challenges.push({
      type,
      question: row.question,
      explanation: row.explanation_fa || null,
      options: shuffle(
        [
          parseOption(row.answer, true),
          ...wrong.map((w) => parseOption(w, false)),
        ],
        row.question
      ),
    });
  });

  return [...courses.values()];
};

const main = async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");

  const file = path.resolve(process.argv[2] ?? "content/lessons.csv");
  const courses = readCourses(file);

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  console.log(`Seeding database from ${path.relative(process.cwd(), file)} …`);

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
          order: ui + 1,
        })
        .returning();

      for (const [li, lesson] of [...unit.lessons.values()].entries()) {
        const [l] = await db
          .insert(schema.lessons)
          .values({ unitId: u.id, title: lesson.title, order: li + 1 })
          .returning();

        for (const [ci, challenge] of lesson.challenges.entries()) {
          const [ch] = await db
            .insert(schema.challenges)
            .values({
              lessonId: l.id,
              type: challenge.type,
              question: challenge.question,
              explanation: challenge.explanation,
              order: ci + 1,
            })
            .returning();

          await db.insert(schema.challengeOptions).values(
            challenge.options.map((o) => ({
              challengeId: ch.id,
              text: o.text,
              correct: o.correct,
              imageSrc: o.imageSrc,
            }))
          );
          exercises++;
        }
      }
    }
  }

  console.log(`Done: ${courses.length} course(s), ${exercises} exercises.`);
  await pool.end();
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

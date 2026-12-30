/**
 * Loads the learning content into the database:
 *   content/lessons.csv        your own lessons (always first)
 *   content/generated/*.csv    lessons created by `pnpm content:import`
 *   content/generated/words.json  dictionary for the "Wörter" page
 *
 * Usage:  pnpm db:seed               (the files above)
 *         pnpm db:seed my-file.csv   (only this CSV, same columns)
 *         pnpm db:seed --reset       (also delete the learning progress)
 *
 * Deletes all content and inserts it again. The learning progress (finished
 * exercises, reviews, points, hearts, streak) is kept: exercises are matched
 * by level, type, question and correct answer, so they survive new imports
 * and regrouped lessons. Exercises whose text changed start again.
 *
 * Columns (one row = one exercise):
 *   course, level, unit, unit_description, unit_icon (optional), lesson,
 *   type, question, answer, wrong_1, wrong_2, wrong_3, explanation_fa
 *
 * - level: A1, A2, B1, B2, C1 or C2
 * - type:  SELECT (question + English answers) or
 *          ASSIST (English sentence + its meaning as answers)
 * - answer / wrong_*: text, optionally with a picture and audio:
 *   "apple|/img/apple.svg" or "apple||https://…/apple.mp3"
 * - Rows keep their order: units, lessons and exercises appear as in the file.
 */
import "dotenv/config";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "../db/schema";
import { CHALLENGE_TYPES } from "../lib/challenge-types";
import { collectContentNotes } from "../lib/content-checks";
import {
  buildGrammarTopics,
  parseGrammarCsv,
  type GrammarTopicSeed,
} from "../lib/grammar-content";
import { guessPart, isLessonPart, type LessonPart } from "../lib/lesson-parts";
import { SOURCES } from "../lib/sources";
import {
  isValidationStatus,
  normalizePersian,
  VALIDATION_STATUSES,
  type ValidationStatus,
} from "../lib/validation";
import { exerciseWord } from "../lib/word-review";
import { isPluralWord, shortMeaning } from "./import/grammar";

const SOURCE_KEYS = new Set(
  SOURCES.flatMap((source) => (source.key ? [source.key] : []))
);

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
  part?: string;
  source?: string;
  original_id?: string;
  status?: string;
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
  part: LessonPart;
  options: Option[];
  source: string;
  originalId: string | null;
  status: ValidationStatus;
  notes: string[];
  /** file and line, for the validation report */
  where: string;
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

    const source = row.source || "own";
    if (!SOURCE_KEYS.has(source))
      fail(`source "${source}" is unknown (see lib/sources.ts).`);
    if (row.status && !isValidationStatus(row.status))
      fail(`status must be one of ${VALIDATION_STATUSES.join(", ")}.`);

    // Arabic ي/ك → Persian ی/ک, spaces
    for (const key of [
      "question",
      "answer",
      "wrong_1",
      "wrong_2",
      "wrong_3",
      "explanation_fa",
    ] as const)
      if (row[key]) row[key] = normalizePersian(row[key]!);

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
      part: isLessonPart(row.part ?? "")
        ? (row.part as LessonPart)
        : guessPart(type, row.question, row.unit),
      source,
      originalId: row.original_id || null,
      // only a person marks content as checked: rows of your own file
      status:
        source === "own" && row.status === "verified"
          ? "verified"
          : "unverified",
      notes: [],
      where: `${path.basename(file)}:${line}`,
      options: shuffle(options, row.question),
    });
  });
};

/* ---------- automatic checks (import gates) ---------- */

// Basic words that are not in the word lists
const BASIC_WORDS =
  `one two three four five six seven eight nine ten eleven twelve thirteen
  fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty
  fifty sixty seventy eighty ninety hundred thousand million a an the`.split(
    /\s+/
  );

/**
 * Checks every exercise; one that fails a check gets "needs_review" with a
 * note (shown in the report, hidden with LESSON_MIN_STATUS=unverified).
 * @param courses Parsed course/unit/lesson tree from CSV sources
 * @param known English words and word forms, null = skip the spelling check
 * @param meaningByEnglish Persian meaning lookup by normalized English word
 */
const checkContent = (
  courses: Course[],
  known: Set<string> | null,
  meaningByEnglish: Map<string, string>
) => {
  const seen = new Map<string, string>();
  for (const course of courses)
    for (const unit of course.units.values())
      for (const lesson of unit.lessons.values())
        for (const c of lesson.challenges) {
          c.notes.push(
            ...collectContentNotes(
              { type: c.type, question: c.question, options: c.options },
              {
                knownEnglishWords: known,
                meaningByEnglish,
                isPluralWord,
              }
            )
          );

          const key = progressKey(
            unit.level,
            c.type,
            c.question,
            c.options.filter((o) => o.correct).map((o) => o.text)
          );
          if (seen.has(key)) c.notes.push(`doppelt, auch in ${seen.get(key)}`);
          else seen.set(key, c.where);

          c.notes = [...new Set(c.notes)];

          if (c.notes.length && c.status !== "verified")
            c.status = "needs_review";
        }
};

/** Terms and word forms of the glossary, lower case. */
const glossaryWords = (file: string) => {
  const g = JSON.parse(readFileSync(file, "utf8")) as {
    entries: { term: string }[];
    forms: { form: string }[];
  };
  return [
    ...g.entries.map((e) => e.term.toLowerCase()),
    ...g.forms.map((f) => f.form.toLowerCase()),
  ];
};

/** Writes the list of exercises that need a review. */
const writeReport = (courses: Course[], file: string | null) => {
  const all = courses.flatMap((course) =>
    [...course.units.values()].flatMap((unit) =>
      [...unit.lessons.values()].flatMap((lesson) =>
        lesson.challenges.map((c) => ({ unit, lesson, c }))
      )
    )
  );
  const count = (status: ValidationStatus) =>
    all.filter(({ c }) => c.status === status).length;
  const summary = {
    verified: count("verified"),
    unverified: count("unverified"),
    needs_review: count("needs_review"),
  };
  if (file)
    writeFileSync(
      file,
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          summary,
          needsReview: all
            .filter(({ c }) => c.status === "needs_review")
            .map(({ unit, lesson, c }) => ({
              where: c.where,
              level: unit.level,
              unit: unit.title,
              lesson: lesson.title,
              type: c.type,
              question: c.question,
              source: c.source,
              notes: c.notes,
            })),
        },
        null,
        2
      )
    );
  return summary;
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
  id?: string;
  forms?: string[];
  source?: string;
  originalId?: string | null;
  validationStatus?: ValidationStatus;
  noLesson?: boolean;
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

const readGrammarTopics = (files: string[]) => {
  const merged = new Map<string, GrammarTopicSeed>();
  for (const file of files) {
    const parsed = parseGrammarCsv(readFileSync(file, "utf8"));
    const topics = buildGrammarTopics(parsed, path.basename(file));
    for (const topic of topics) merged.set(topic.slug, topic);
  }
  return [...merged.values()];
};

const grammarSlugFromQuestion = (question: string) => {
  const q = question.toLowerCase();
  if (q.includes("plural")) return "plural-nouns";
  if (q.includes("a/an") || q.includes("it is ___")) return "articles-a-an-the";
  if (q.includes("he/she/it") || q.includes("simple present"))
    return "present-simple";
  if (q.includes("past participle")) return "past-participle";
  if (q.includes("simple past") || q.includes("past von")) return "past-simple";
  if (q.includes("komparativ") || q.includes("superlativ") || q.includes("than"))
    return "comparatives-superlatives";
  if (q.includes("satzbau")) return "sentence-order-basics";
  return null;
};

/* ---------- keep the learning progress across reloads ---------- */

/** Identifies an exercise independent of its database id. */
const progressKey = (
  level: string,
  type: string,
  question: string,
  correct: string[]
) =>
  createHash("sha1")
    .update(
      [level, type, question.trim(), [...correct].sort().join("\u0001")].join(
        "\u0000"
      )
    )
    .digest("hex");

type SavedProgress = {
  progress: {
    user_id: string;
    completed: boolean;
    key: string;
    qkey?: string;
  }[];
  reviews: (Record<string, unknown> & {
    key: string | null;
    qkey?: string | null;
    english: string | null;
  })[];
  activeCourse: { user_id: string; title: string }[];
  users: Record<string, unknown>[];
  activity: Record<string, unknown>[];
  /** Finished lessons: they stay finished even if exercises are added. */
  lessons: { user_id: string; key: string; nkey?: string }[];
  /** The lesson each learner worked on last: the app continues there. */
  lastLessons: { user_id: string; key: string; nkey?: string }[];
  /** Tables without a link to the content: the import never touches them,
      so they are only read back into an empty database. */
  own: Record<string, Record<string, unknown>[]>;
};

const OWN_TABLES = [
  "exercise_attempts",
  "user_mistakes",
  "game_results",
  "mission_runs",
  "word_notes",
  "diary_entries",
  "user_achievements",
  "ai_exercises",
] as const;

/* Fallback when the answers of an exercise changed (new wrong answers or
   tiles after a content update): the same level, type and question. */
const questionKey = (level: string, type: string, question: string) =>
  "q:" + progressKey(level, type, question, []);

const lessonKey = (level: string, unit: string, lesson: string) =>
  createHash("sha1").update([level, unit, lesson].join("\u0000")).digest("hex");

/* Lesson titles list their words ("2. men, child, friend"). When a wrong
   word is taken out the title changes, but its number in the unit stays:
   that is enough to recognise a finished A1 lesson. */
const lessonNumberKey = (level: string, unit: string, lesson: string) => {
  const number = /^(\d+)\./.exec(lesson)?.[1];
  return number ? "n:" + lessonKey(level, unit, number) : undefined;
};

const KEY_SQL = `
  select c.id,
         u.level,
         c.type::text as type,
         c.question,
         coalesce(array_agg(o.text) filter (where o.correct), '{}') as correct
  from challenges c
  join lessons l on l.id = c.lesson_id
  join units u on u.id = l.unit_id
  left join challenge_options o on o.challenge_id = c.id
  group by c.id, u.level`;

const saveProgress = async (pool: Pool): Promise<SavedProgress> => {
  const keyed = await pool.query<{
    id: number;
    level: string;
    type: string;
    question: string;
    correct: string[];
  }>(KEY_SQL);
  const keyById = new Map(
    keyed.rows.map((r) => [
      r.id,
      progressKey(r.level, r.type, r.question, r.correct),
    ])
  );
  const qkeyById = new Map(
    keyed.rows.map((r) => [r.id, questionKey(r.level, r.type, r.question)])
  );

  const progress = await pool.query<{
    user_id: string;
    challenge_id: number;
    completed: boolean;
  }>("select user_id, challenge_id, completed from challenge_progress");
  const reviews = await pool.query<
    Record<string, unknown> & {
      challenge_id: number | null;
      english: string | null;
    }
  >(
    `select r.user_id, r.challenge_id, w.english, r.ease, r.interval_days,
            r.due_at, r.reps, r.lapses, r.last_result
     from reviews r left join words w on w.id = r.word_id`
  );
  const activeCourse = await pool.query<{ user_id: string; title: string }>(
    `select p.user_id, c.title from user_progress p
     join courses c on c.id = p.active_course_id`
  );

  const own: SavedProgress["own"] = {};
  for (const table of OWN_TABLES)
    own[table] = (
      await pool.query<{ row: Record<string, unknown> }>(
        `select to_jsonb(x) - 'id' as row from ${table} x order by id`
      )
    ).rows.map((r) => r.row);

  return {
    own,
    progress: progress.rows
      .filter((p) => keyById.has(p.challenge_id))
      .map((p) => ({
        user_id: p.user_id,
        completed: p.completed,
        key: keyById.get(p.challenge_id)!,
        qkey: qkeyById.get(p.challenge_id),
      })),
    reviews: reviews.rows.map(({ challenge_id, ...r }) => ({
      ...r,
      key: challenge_id ? (keyById.get(challenge_id) ?? null) : null,
      qkey: challenge_id ? (qkeyById.get(challenge_id) ?? null) : null,
    })),
    activeCourse: activeCourse.rows,
    users: (
      await pool.query(
        `select user_id, user_name, user_image_src, hearts, points, daily_goal
         from user_progress`
      )
    ).rows,
    activity: (
      await pool.query(
        `select user_id, activity_date, xp, lessons, reviews, uses from daily_activity`
      )
    ).rows,
    lessons: (
      await pool.query<{
        user_id: string;
        level: string;
        unit: string;
        lesson: string;
      }>(
        `select p.user_id, u.level, u.title as unit, l.title as lesson
         from challenge_progress p
         join challenges c on c.id = p.challenge_id
         join lessons l on l.id = c.lesson_id
         join units u on u.id = l.unit_id
         where p.completed
         group by p.user_id, u.level, u.title, l.id, l.title
         having count(*) = (select count(*) from challenges x where x.lesson_id = l.id)`
      )
    ).rows.map((r) => ({
      user_id: r.user_id,
      key: lessonKey(r.level, r.unit, r.lesson),
      nkey: lessonNumberKey(r.level, r.unit, r.lesson),
    })),
    lastLessons: (
      await pool.query<{
        user_id: string;
        level: string;
        unit: string;
        lesson: string;
      }>(
        `select p.user_id, u.level, u.title as unit, l.title as lesson
         from user_progress p
         join lessons l on l.id = p.last_lesson_id
         join units u on u.id = l.unit_id`
      )
    ).rows.map((r) => ({
      user_id: r.user_id,
      key: lessonKey(r.level, r.unit, r.lesson),
      nkey: lessonNumberKey(r.level, r.unit, r.lesson),
    })),
  };
};

/* A copy of the progress in a file (backups/), so it also survives a new
   database: a fresh clone, another computer or "docker compose down -v". */
const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR ?? "backups");
const LATEST = path.join(BACKUP_DIR, "progress-latest.json");

// Only real learning progress counts. A database with users but no
// progress is what an interrupted seed leaves behind (the content was
// deleted, the rest not yet loaded): then the backup must not be
// overwritten with nothing, but used.
const hasProgress = (saved: SavedProgress) =>
  saved.progress.length > 0 ||
  saved.reviews.length > 0 ||
  saved.lessons.length > 0;

const writeBackup = (saved: SavedProgress) => {
  mkdirSync(BACKUP_DIR, { recursive: true });
  const json = JSON.stringify({
    version: 1,
    savedAt: new Date().toISOString(),
    ...saved,
  });
  writeFileSync(LATEST, json);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  writeFileSync(path.join(BACKUP_DIR, `progress-${stamp}.json`), json);
  // keep the 10 newest dated copies
  readdirSync(BACKUP_DIR)
    .filter((f) => /^progress-\d{4}-.*\.json$/.test(f))
    .sort()
    .slice(0, -10)
    .forEach((f) => rmSync(path.join(BACKUP_DIR, f)));
};

const readBackup = (): SavedProgress | null => {
  if (!existsSync(LATEST)) return null;
  const data = JSON.parse(readFileSync(LATEST, "utf8"));
  return {
    progress: data.progress ?? [],
    reviews: data.reviews ?? [],
    activeCourse: data.activeCourse ?? [],
    users: data.users ?? [],
    activity: data.activity ?? [],
    lessons: data.lessons ?? [],
    lastLessons: data.lastLessons ?? [],
    own: data.own ?? {},
  };
};

/** Only from the backup file into an empty database. */
const restoreOwn = async (pool: Pool, own: SavedProgress["own"]) => {
  for (const table of OWN_TABLES) {
    const rows = own[table] ?? [];
    if (rows.length === 0 || (await pool.query(`select 1 from ${table} limit 1`)).rowCount)
      continue;
    const columns = Object.keys(rows[0])
      .map((c) => `"${c.replaceAll('"', "")}"`)
      .join(", ");
    await pool.query(
      `insert into ${table} (${columns})
       select ${columns} from jsonb_populate_recordset(null::${table}, $1::jsonb)`,
      [JSON.stringify(rows)]
    );
  }
};

const restoreProgress = async (
  pool: Pool,
  saved: SavedProgress,
  challengeIdByKey: Map<string, number>,
  lessonIdByKey: Map<string, number>
) => {
  const findLesson = (l: { key: string; nkey?: string }) =>
    lessonIdByKey.get(l.key) ?? (l.nkey ? lessonIdByKey.get(l.nkey) : undefined);
  for (const u of saved.users)
    await pool.query(
      `insert into user_progress
         (user_id, user_name, user_image_src, hearts, points, daily_goal)
       values ($1, $2, $3, $4, $5, $6) on conflict do nothing`,
      [
        u.user_id,
        u.user_name,
        u.user_image_src,
        u.hearts,
        u.points,
        u.daily_goal,
      ]
    );
  for (const a of saved.activity)
    await pool.query(
      `insert into daily_activity (user_id, activity_date, xp, lessons, reviews, uses)
       values ($1, $2, $3, $4, $5, $6) on conflict do nothing`,
      [a.user_id, a.activity_date, a.xp, a.lessons, a.reviews, a.uses ?? 0]
    );

  let exercises = 0;
  for (const p of saved.progress) {
    const id =
      challengeIdByKey.get(p.key) ??
      (p.qkey ? challengeIdByKey.get(p.qkey) : undefined);
    if (!id) continue;
    await pool.query(
      `insert into challenge_progress (user_id, challenge_id, completed)
       values ($1, $2, $3) on conflict do nothing`,
      [p.user_id, id, p.completed]
    );
    exercises++;
  }

  // A lesson that was finished stays finished, even when the new content
  // has more or other exercises in it.
  let lessons = 0;
  for (const l of saved.lessons) {
    const id = findLesson(l);
    if (!id) continue;
    await pool.query(
      `insert into challenge_progress (user_id, challenge_id, completed)
       select $1, id, true from challenges where lesson_id = $2
       on conflict (user_id, challenge_id) do update set completed = true`,
      [l.user_id, id]
    );
    lessons++;
  }

  let reviews = 0;
  for (const r of saved.reviews) {
    const challengeId =
      (r.key ? challengeIdByKey.get(r.key) : undefined) ??
      (r.qkey ? challengeIdByKey.get(r.qkey) : undefined);
    const word = r.english
      ? await pool.query<{ id: number }>(
          "select id from words where english = $1",
          [r.english]
        )
      : null;
    const wordId = word?.rows[0]?.id;
    if (!challengeId && !wordId) continue;
    await pool.query(
      `insert into reviews (user_id, challenge_id, word_id, ease, interval_days,
                            due_at, reps, lapses, last_result)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict do nothing`,
      [
        r.user_id,
        challengeId ?? null,
        challengeId ? null : wordId,
        r.ease,
        r.interval_days,
        r.due_at,
        r.reps,
        r.lapses,
        r.last_result,
      ]
    );
    reviews++;
  }

  for (const l of saved.lastLessons) {
    const id = findLesson(l);
    if (id)
      await pool.query(
        "update user_progress set last_lesson_id = $2 where user_id = $1",
        [l.user_id, id]
      );
  }

  for (const a of saved.activeCourse)
    await pool.query(
      `update user_progress set active_course_id =
         (select id from courses where title = $2 order by id limit 1)
       where user_id = $1`,
      [a.user_id, a.title]
    );

  return `Progress kept: ${lessons} finished lessons, ${exercises} exercises, ${reviews} reviews.`;
};

/** Learned words a day that come back when old progress is taken over. */
const START_PER_DAY = 20;

/**
 * Every word learned in a lesson belongs in the review. Lessons finished
 * before that existed left no trace there: add their words once, about 20
 * a day, so there is no mountain on the first morning.
 */
const startWordReviews = async (pool: Pool, corrected: string[]) => {
  const done = await pool.query<{
    user_id: string;
    type: string;
    part: string | null;
    question: string;
    options: { text: string; correct: boolean }[];
  }>(
    `select p.user_id, c.type::text as type, c.part, c.question,
            json_agg(json_build_object('text', o.text, 'correct', o.correct)) as options
     from challenge_progress p
     join challenges c on c.id = p.challenge_id
     join challenge_options o on o.challenge_id = c.id
     where p.completed and c.part in ('vocabulary', 'spelling')
     group by p.user_id, c.id
     order by c.id`
  );
  const byUser = new Map<string, Set<string>>();
  for (const row of done.rows) {
    const word = exerciseWord(row.type, row.part, row.question, row.options);
    if (!word) continue;
    if (!byUser.has(row.user_id)) byUser.set(row.user_id, new Set());
    byUser.get(row.user_id)!.add(word);
  }
  let added = 0;
  for (const [userId, learned] of byUser) {
    const missing = await pool.query<{ id: number }>(
      `select w.id from words w
       where w.taught and lower(w.english) = any($2)
         and not exists (select 1 from reviews r
                         where r.word_id = w.id and r.user_id = $1)
       order by lower(w.english) = any($3) desc,
                array_position($2, lower(w.english))`,
      [userId, [...learned], corrected]
    );
    for (const [i, word] of missing.rows.entries()) {
      const day = Math.floor(i / START_PER_DAY);
      const due = new Date();
      if (day > 0) {
        due.setUTCDate(due.getUTCDate() + day);
        due.setUTCHours(3, 0, 0, 0);
      }
      const result = await pool.query(
        `insert into reviews (user_id, word_id, due_at) values ($1, $2, $3)
         on conflict do nothing`,
        [userId, word.id, due.toISOString()]
      );
      added += result.rowCount ?? 0;
    }
  }
  return added;
};

const main = async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");

  const args = process.argv.slice(2);
  const reset = args.includes("--reset");
  const backupOnly = args.includes("--backup-only");
  const fileArg = args.find((a) => !a.startsWith("--"));
  const generatedDir = path.resolve("content/generated");
  const files = fileArg
    ? [path.resolve(fileArg)]
    : [
        path.resolve("content/lessons.csv"),
        ...(existsSync(generatedDir)
          ? readdirSync(generatedDir)
              .filter((f) => f.endsWith(".csv") && !f.startsWith("grammar"))
              .sort()
              .map((f) => path.join(generatedDir, f))
          : []),
      ];
  const wordsFile = path.join(generatedDir, "words.json");
  const wordEntries =
    existsSync(wordsFile) && existsSync(generatedDir)
      ? (JSON.parse(readFileSync(wordsFile, "utf8")) as WordEntry[])
      : [];
  const meaningByEnglish = new Map(
    wordEntries
      .filter((word) => !!word.english && !!word.meaningFa)
      .map((word) => [word.english.toLowerCase(), shortMeaning(word.meaningFa)])
  );
  const audioByWord = new Map(
    wordEntries
      .filter(
        (word): word is WordEntry & { audioUrl: string } => !!word.audioUrl
      )
      .map((word) => [word.english.toLowerCase(), word.audioUrl])
  );
  const courses = readCourses(files, audioByWord);

  // Known English words for the spelling check: dictionary + glossary
  const glossaryJson = path.join(generatedDir, "glossary.json");
  const known = existsSync(glossaryJson)
    ? new Set<string>([
        ...wordEntries.flatMap((w) => [
          w.english.toLowerCase(),
          ...(w.forms ?? []).map((f) => f.toLowerCase()),
        ]),
        ...glossaryWords(glossaryJson),
        ...BASIC_WORDS,
      ])
    : null;
  checkContent(courses, known, meaningByEnglish);
  const report = writeReport(
    courses,
    existsSync(generatedDir)
      ? path.join(generatedDir, "validation-report.json")
      : null
  );
  const tipsFile = path.resolve("content/tips.csv");
  const tips = existsSync(tipsFile) ? readTips(tipsFile) : [];
  const generatedGrammarFile = path.join(generatedDir, "grammar.csv");
  const generatedCefrjGrammarFile = path.join(generatedDir, "grammar-cefrj.csv");
  const manualGrammarFile = path.resolve("content/grammar.csv");
  const grammarFiles = [
    ...(existsSync(generatedCefrjGrammarFile) ? [generatedCefrjGrammarFile] : []),
    ...(existsSync(generatedGrammarFile)
      ? [generatedGrammarFile]
      : existsSync(manualGrammarFile)
        ? [manualGrammarFile]
        : []),
  ];
  const grammarTopics = grammarFiles.length ? readGrammarTopics(grammarFiles) : [];
  for (const topic of grammarTopics) {
    if (!SOURCE_KEYS.has(topic.source))
      throw new Error(
        `grammar topic "${topic.slug}": unknown source "${topic.source}" (see lib/sources.ts).`
      );
    for (const example of topic.examples)
      if (!SOURCE_KEYS.has(example.source))
        throw new Error(
          `grammar example in "${topic.slug}": unknown source "${example.source}" (see lib/sources.ts).`
        );
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  console.log(
    `Seeding database from ${files.map((f) => path.relative(process.cwd(), f)).join(", ")} …`
  );

  // Remember the progress before the content is replaced (see top of file).
  // Empty database (new clone, new computer): take it from the backup file.
  // --reset: also forget the latest backup, so the next seed starts from
  // zero too (the dated copies in backups/ stay, to undo a mistake).
  if (reset && existsSync(LATEST)) rmSync(LATEST);
  let saved = reset ? null : await saveProgress(pool);
  let fromBackup = false;
  if (saved && hasProgress(saved)) writeBackup(saved);
  else if (saved) {
    const backup = readBackup();
    if (backup) {
      saved = backup;
      fromBackup = true;
    }
  }
  if (backupOnly) {
    console.log(
      saved && hasProgress(saved) && !fromBackup
        ? `Progress saved to ${path.relative(process.cwd(), LATEST)}.`
        : "No progress to save."
    );
    await pool.end();
    return;
  }
  if (reset) await db.delete(schema.userProgress);
  else await db.update(schema.userProgress).set({ activeCourseId: null });

  // Deleting courses cascades to units, lessons, exercises, options and
  // their progress; it is restored below.
  await db.delete(schema.courses);

  // Sources with name and license (every exercise points to one)
  for (const source of SOURCES)
    if (source.key)
      await db
        .insert(schema.contentSources)
        .values({
          key: source.key,
          name: source.name,
          url: source.url,
          license: source.license,
          licenseUrl: source.licenseUrl,
          commercial: source.commercial ?? false,
          generated: source.generated ?? false,
        })
        .onConflictDoUpdate({
          target: schema.contentSources.key,
          set: {
            name: source.name,
            url: source.url,
            license: source.license,
            licenseUrl: source.licenseUrl,
            commercial: source.commercial ?? false,
            generated: source.generated ?? false,
          },
        });
  const challengeIdByKey = new Map<string, number>();
  const lessonIdByKey = new Map<string, number>();
  const grammarTopicIdBySlug = new Map<string, number>();

  await db.delete(schema.grammarMistakes);
  await db.delete(schema.grammarExamples);
  await db.delete(schema.grammarTopics);

  if (grammarTopics.length > 0) {
    const insertedTopics = await db
      .insert(schema.grammarTopics)
      .values(
        grammarTopics.map((topic) => ({
          slug: topic.slug,
          level: topic.level,
          titleEn: topic.titleEn,
          titleFa: topic.titleFa,
          titleDe: topic.titleDe,
          summaryFa: topic.summaryFa,
          explanationFa: topic.explanationFa,
          explanationDe: topic.explanationDe,
          source: topic.source,
          originalId: topic.originalId,
          validationStatus: topic.status,
          moreUrl: topic.moreUrl,
        }))
      )
      .returning({
        id: schema.grammarTopics.id,
        slug: schema.grammarTopics.slug,
      });

    for (const topic of insertedTopics) grammarTopicIdBySlug.set(topic.slug, topic.id);

    const exampleRows: (typeof schema.grammarExamples.$inferInsert)[] = [];
    for (const topic of grammarTopics) {
      const topicId = grammarTopicIdBySlug.get(topic.slug);
      if (!topicId) continue;
      for (const example of topic.examples)
        exampleRows.push({
          topicId,
          en: example.en,
          fa: example.fa,
          noteFa: example.noteFa,
          source: example.source,
          originalId: example.originalId,
          validationStatus: example.status,
        });
    }
    if (exampleRows.length) await db.insert(schema.grammarExamples).values(exampleRows);

    const mistakeRows: (typeof schema.grammarMistakes.$inferInsert)[] = [];
    for (const topic of grammarTopics) {
      const topicId = grammarTopicIdBySlug.get(topic.slug);
      if (!topicId) continue;
      for (const mistake of topic.mistakes)
        mistakeRows.push({
          topicId,
          wrongEn: mistake.wrongEn,
          rightEn: mistake.rightEn,
          whyFa: mistake.whyFa,
          validationStatus: mistake.status,
        });
    }
    if (mistakeRows.length) await db.insert(schema.grammarMistakes).values(mistakeRows);
  }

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
              grammarTopicId:
                challenge.part === "grammar"
                  ? (grammarTopicIdBySlug.get(
                      grammarSlugFromQuestion(challenge.question) ?? ""
                    ) ?? null)
                  : null,
              lessonId: l.id,
              type: challenge.type,
              question: challenge.question,
              explanation: challenge.explanation,
              part: challenge.part,
              source: challenge.source,
              originalId: challenge.originalId,
              validationStatus: challenge.status,
              validationNotes: challenge.notes.join("; ") || null,
              order: ci + 1,
            }))
          )
          .returning({
            id: schema.challenges.id,
            order: schema.challenges.order,
          });

        lessonIdByKey.set(
          lessonKey(unit.level, unit.title, lesson.title),
          l.id
        );
        const nkey = lessonNumberKey(unit.level, unit.title, lesson.title);
        if (nkey && !lessonIdByKey.has(nkey)) lessonIdByKey.set(nkey, l.id);
        const idByOrder = new Map(inserted.map((c) => [c.order, c.id]));
        lesson.challenges.forEach((challenge, ci) => {
          const id = idByOrder.get(ci + 1)!;
          challengeIdByKey.set(
            progressKey(
              unit.level,
              challenge.type,
              challenge.question,
              challenge.options.filter((o) => o.correct).map((o) => o.text)
            ),
            id
          );
          const qkey = questionKey(
            unit.level,
            challenge.type,
            challenge.question
          );
          if (!challengeIdByKey.has(qkey)) challengeIdByKey.set(qkey, id);
        });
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
  const before = await db
    .select({ english: schema.words.english, fa: schema.words.meaningFa })
    .from(schema.words);
  const mainPart = (fa: string | null) => fa?.split(/[،,؛]/)[0].trim();
  const now = new Map(wordEntries.map((w) => [w.english, w.meaningFa]));
  /** learned with another meaning than today: practise these first */
  const corrected = before
    .filter((w) => mainPart(w.fa) !== mainPart(now.get(w.english) ?? null))
    .map((w) => w.english.toLowerCase());
  await db.delete(schema.words);
  let wordCount = 0;
  if (!fileArg && wordEntries.length > 0) {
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
            source: w.source ?? "openjam",
            originalId:
              w.originalId ?? (w.id ? `openjam:${w.id}` : w.english.toLowerCase()),
            validationStatus: w.validationStatus ?? "unverified",
            taught: !w.noLesson,
          }))
        )
        .onConflictDoNothing();
    }
    wordCount = wordEntries.length;
  }

  // Glossary for the word hints (tap or hover a word in a lesson)
  const glossaryFile = path.join(generatedDir, "glossary.json");
  let glossaryCount = 0;
  if (!fileArg && existsSync(glossaryFile)) {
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

  const restored = saved
    ? (fromBackup ? "From backup file. " : "") +
      (await restoreProgress(pool, saved, challengeIdByKey, lessonIdByKey))
    : "progress reset";
  if (saved && fromBackup) await restoreOwn(pool, saved.own);
  const started = await startWordReviews(pool, corrected);
  if (started > 0)
    console.log(`${started} learned words added to the review.`);

  console.log(
    `Done: ${courses.length} course(s), ${exercises} exercises, ${wordCount} dictionary words, ${glossaryCount} glossary entries, ${tips.length} tips, ${grammarTopics.length} grammar topics. ${restored}`
  );
  console.log(
    `Review status: ${report.verified} verified, ${report.unverified} unverified, ${report.needs_review} need review` +
      (report.needs_review
        ? " (see content/generated/validation-report.json)"
        : "")
  );
  await pool.end();
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

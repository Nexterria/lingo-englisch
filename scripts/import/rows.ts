import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/** One exercise = one CSV row, same columns as content/lessons.csv. */
export type ExerciseRow = {
  course: string;
  level: string;
  unit: string;
  unit_description: string;
  unit_icon?: string;
  lesson: string;
  type:
    | "SELECT"
    | "ASSIST"
    | "ORDER"
    | "TYPE"
    | "MATCH"
    | "LISTEN"
    | "LISTEN_TYPE"
    | "TRANSLATE";
  question: string;
  answer: string;
  wrong: string[];
  explanation_fa?: string;
};

export const COLUMNS = [
  "course",
  "level",
  "unit",
  "unit_description",
  "unit_icon",
  "lesson",
  "type",
  "question",
  "answer",
  "wrong_1",
  "wrong_2",
  "wrong_3",
  "explanation_fa",
] as const;

/** Answer cell: "text", "text|image" or "text|image|audio". */
export const option = (
  text: string,
  image?: string | null,
  audio?: string | null
) => {
  const clean = text.replaceAll("|", "/");
  if (!image && !audio) return clean;
  if (!audio) return `${clean}|${image}`;
  return `${clean}|${image ?? ""}|${audio}`;
};

const quote = (value: string) =>
  /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

export const writeRows = (file: string, rows: ExerciseRow[]) => {
  mkdirSync(path.dirname(file), { recursive: true });

  const lines = [COLUMNS.join(",")];
  for (const row of rows) {
    const [w1 = "", w2 = "", w3 = ""] = row.wrong;
    lines.push(
      [
        row.course,
        row.level,
        row.unit,
        row.unit_description,
        row.unit_icon ?? "",
        row.lesson,
        row.type,
        row.question,
        row.answer,
        w1,
        w2,
        w3,
        row.explanation_fa ?? "",
      ]
        .map((cell) => quote(cell.replace(/\s+/g, " ").trim()))
        .join(",")
    );
  }

  writeFileSync(file, lines.join("\n") + "\n");
};

/** Splits a list into chunks of `size`. */
export const chunk = <T>(items: T[], size: number) => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    out.push(items.slice(i, i + size));
  return out;
};

/** Picks up to `count` distinct items other than `exclude` (deterministic). */
export const pickOthers = <T>(
  items: T[],
  exclude: T,
  count: number,
  seed: number
): T[] => {
  const pool = [...new Set(items)].filter((item) => item !== exclude);
  if (pool.length === 0) return [];
  const start = Math.abs(seed) % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)].slice(0, count);
};

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];
export const levelIndex = (level: string) => LEVELS.indexOf(level as Level);

/** Escapes a string for use inside a RegExp. */
export const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The lessons of content/lessons.csv: their words count as known, too. */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";

import { practiceSentence, type LessonWord } from "./known-words";
import type { ExerciseRow } from "./rows";

const OWN = path.join(process.cwd(), "content", "lessons.csv");

export type Row = Pick<
  ExerciseRow,
  | "level"
  | "unit"
  | "lesson"
  | "type"
  | "question"
  | "answer"
  | "source"
  | "original_id"
>;
export type RowLesson = { level: string; words: LessonWord[]; rows: Row[] };

export const readRows = (file: string) =>
  parse(readFileSync(file, "utf8"), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }) as Row[];

/** The rows of a file, one group per lesson. */
export const groupLessons = (
  rows: Row[],
  wordsOf: (rows: Row[]) => LessonWord[]
) => {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = `${row.level}::${row.unit}::${row.lesson}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  return [...groups.values()].map((list): RowLesson => ({
    level: list[0].level,
    words: wordsOf(list),
    rows: list,
  }));
};

/** The English words of an own lesson (the file has no word list). */
const ownWords = (rows: Row[]): LessonWord[] =>
  rows
    .flatMap((row) => {
      if (row.type === "MATCH")
        return row.answer.split(";").map((pair) => pair.split("=")[0]);
      if (row.type === "ASSIST") return [row.question];
      return [practiceSentence(row) ?? row.answer.split("|")[0]];
    })
    .flatMap((text) => text.match(/[A-Za-z]+/g) ?? [])
    .map((word) => ({ english: word.toLowerCase(), forms: [] }));

export const loadOwnLessons = () =>
  existsSync(OWN) ? groupLessons(readRows(OWN), ownWords) : [];

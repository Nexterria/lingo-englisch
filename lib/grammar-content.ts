import { parse } from "csv-parse/sync";

import {
  VALIDATION_STATUSES,
  isValidationStatus,
  type ValidationStatus,
} from "./validation";

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const GRAMMAR_ROW_KINDS = ["topic", "example", "mistake"] as const;
export type GrammarRowKind = (typeof GRAMMAR_ROW_KINDS)[number];

export type GrammarCsvRow = {
  kind: GrammarRowKind;
  slug: string;
  level?: string;
  title_en?: string;
  title_fa?: string;
  title_de?: string;
  summary_fa?: string;
  explanation_fa?: string;
  explanation_de?: string;
  en?: string;
  fa?: string;
  note_fa?: string;
  wrong_en?: string;
  right_en?: string;
  why_fa?: string;
  source?: string;
  original_id?: string;
  status?: string;
  more_url?: string;
};

export type GrammarTopicSeed = {
  slug: string;
  level: CefrLevel;
  titleEn: string;
  titleFa: string;
  titleDe: string;
  summaryFa: string;
  explanationFa: string;
  explanationDe: string | null;
  source: string;
  originalId: string | null;
  status: ValidationStatus;
  moreUrl: string | null;
  examples: {
    en: string;
    fa: string;
    noteFa: string | null;
    source: string;
    originalId: string | null;
    status: ValidationStatus;
  }[];
  mistakes: {
    wrongEn: string;
    rightEn: string;
    whyFa: string;
    status: ValidationStatus;
  }[];
};

const must = (
  value: string | undefined,
  file: string,
  line: number,
  column: string
) => {
  if (!value?.trim()) throw new Error(`${file}, line ${line}: "${column}" fehlt.`);
  return value.trim();
};

const normalizeStatus = (
  value: string | undefined,
  file: string,
  line: number
): ValidationStatus => {
  const status = (value || "unverified").trim();
  if (!isValidationStatus(status))
    throw new Error(
      `${file}, line ${line}: status muss ${VALIDATION_STATUSES.join(", ")} sein.`
    );
  return status;
};

export const slugifyGrammar = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’'"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export const parseGrammarCsv = (csv: string) =>
  parse(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    info: true,
  }) as { record: GrammarCsvRow; info: { lines: number } }[];

export const buildGrammarTopics = (
  rows: { record: GrammarCsvRow; info: { lines: number } }[],
  fileName: string
) => {
  const topics = new Map<string, GrammarTopicSeed>();

  for (const { record, info } of rows) {
    const line = info.lines;
    const kind = record.kind?.trim().toLowerCase();
    if (!kind || !GRAMMAR_ROW_KINDS.includes(kind as GrammarRowKind))
      throw new Error(
        `${fileName}, line ${line}: kind muss ${GRAMMAR_ROW_KINDS.join(", ")} sein.`
      );
    const rowKind = kind as GrammarRowKind;

    const source = (record.source || "own").trim() || "own";
    const status = normalizeStatus(record.status, fileName, line);
    const slug = (record.slug?.trim() || slugifyGrammar(record.title_en ?? "")).trim();
    if (!slug)
      throw new Error(`${fileName}, line ${line}: "slug" fehlt und konnte nicht erzeugt werden.`);

    if (rowKind === "topic") {
      const level = must(record.level, fileName, line, "level").toUpperCase();
      if (!CEFR_LEVELS.includes(level as CefrLevel))
        throw new Error(
          `${fileName}, line ${line}: level muss ${CEFR_LEVELS.join(", ")} sein.`
        );
      topics.set(slug, {
        slug,
        level: level as CefrLevel,
        titleEn: must(record.title_en, fileName, line, "title_en"),
        titleFa: must(record.title_fa, fileName, line, "title_fa"),
        titleDe: must(record.title_de, fileName, line, "title_de"),
        summaryFa: must(record.summary_fa, fileName, line, "summary_fa"),
        explanationFa: must(record.explanation_fa, fileName, line, "explanation_fa"),
        explanationDe: record.explanation_de?.trim() || null,
        source,
        originalId: record.original_id?.trim() || null,
        status,
        moreUrl: record.more_url?.trim() || null,
        examples: [],
        mistakes: [],
      });
      continue;
    }

    const topic = topics.get(slug);
    if (!topic)
      throw new Error(
        `${fileName}, line ${line}: ${rowKind} verweist auf unbekannten slug "${slug}".`
      );

    if (rowKind === "example") {
      topic.examples.push({
        en: must(record.en, fileName, line, "en"),
        fa: must(record.fa, fileName, line, "fa"),
        noteFa: record.note_fa?.trim() || null,
        source,
        originalId: record.original_id?.trim() || null,
        status,
      });
    } else {
      topic.mistakes.push({
        wrongEn: must(record.wrong_en, fileName, line, "wrong_en"),
        rightEn: must(record.right_en, fileName, line, "right_en"),
        whyFa: must(record.why_fa, fileName, line, "why_fa"),
        status,
      });
    }
  }

  return [...topics.values()];
};

const csvQuote = (value: string) =>
  /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

const GRAMMAR_COLUMNS: (keyof GrammarCsvRow)[] = [
  "kind",
  "slug",
  "level",
  "title_en",
  "title_fa",
  "title_de",
  "summary_fa",
  "explanation_fa",
  "explanation_de",
  "en",
  "fa",
  "note_fa",
  "wrong_en",
  "right_en",
  "why_fa",
  "source",
  "original_id",
  "status",
  "more_url",
];

export const serializeGrammarCsv = (rows: GrammarCsvRow[]) => {
  const lines = [GRAMMAR_COLUMNS.join(",")];
  for (const row of rows)
    lines.push(
      GRAMMAR_COLUMNS.map((column) => csvQuote((row[column] ?? "").trim())).join(
        ","
      )
    );
  return lines.join("\n") + "\n";
};

export const buildCefrjGrammarRows = (
  csv: string,
  source = "cefrj-grammar"
): GrammarCsvRow[] => {
  const rows = parse(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  }) as Record<string, string>[];

  const topicMap = new Map<
    string,
    { title: string; level: CefrLevel; ids: string[] }
  >();

  for (const row of rows) {
    const title =
      row["Grammatical Item"] || row["grammatical item"] || row["Item"] || "";
    const levelRaw =
      row["CEFR-J Level"] || row["CEFR Level"] || row["CEFR"] || "";
    const level = levelRaw.toUpperCase().replace("PREA1", "A1");
    if (!title || !CEFR_LEVELS.includes(level as CefrLevel)) continue;
    const slug = slugifyGrammar(title);
    if (!slug) continue;
    const id = row["ID"] || row["Id"] || row["id"] || "";

    const current = topicMap.get(slug);
    if (!current) {
      topicMap.set(slug, { title, level: level as CefrLevel, ids: id ? [id] : [] });
      continue;
    }
    if (CEFR_LEVELS.indexOf(level as CefrLevel) < CEFR_LEVELS.indexOf(current.level))
      current.level = level as CefrLevel;
    if (id) current.ids.push(id);
  }

  return [...topicMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([slug, topic]) => ({
      kind: "topic",
      slug,
      level: topic.level,
      title_en: topic.title,
      title_fa: `${topic.title} (بررسی نشده)`,
      title_de: topic.title,
      summary_fa: "این موضوع به‌صورت خودکار از CEFR-J وارد شده و هنوز بررسی نشده است.",
      explanation_fa:
        "این توضیح اولیه است. قبل از استفاده در درس‌ها باید متن فارسی و مثال‌ها توسط مدرس بررسی شوند.",
      explanation_de:
        "Automatisch aus dem CEFR-J Grammar Profile importiert, noch nicht redaktionell geprüft.",
      source,
      original_id: topic.ids.slice(0, 5).join(",") || undefined,
      status: "unverified",
    }));
};

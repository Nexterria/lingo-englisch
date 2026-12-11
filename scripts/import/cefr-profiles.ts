import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "csv-parse/sync";

import { levelIndex } from "./rows";

const PROFILE_DIR = path.join(process.cwd(), "content", "sources", "cefrj");
const WORD_KEYS = ["headword", "word", "lemma", "english", "item", "expression"];
const LEVEL_KEYS = ["cefr-j level", "cefr level", "cefr", "level"];
const ID_KEYS = ["id", "no", "index"];

type LevelInfo = {
  level: string;
  source: string;
  originalId: string | null;
};

const normalizeLevel = (raw: string) => {
  const upper = raw.toUpperCase();
  const hit = upper.match(/A1|A2|B1|B2|C1|C2/);
  return hit?.[0] ?? null;
};

const readCell = (row: Record<string, string>, keys: string[]) => {
  const byKey = new Map(
    Object.entries(row).map(([k, v]) => [k.trim().toLowerCase(), v])
  );
  for (const key of keys) {
    const value = byKey.get(key);
    if (value?.trim()) return value.trim();
  }
  return null;
};

const sourceKeyFromFile = (file: string) =>
  file.toLowerCase().includes("octanove") ? "octanove" : "cefrj";

export const loadLocalCefrProfiles = () => {
  const map = new Map<string, LevelInfo>();
  if (!existsSync(PROFILE_DIR)) return map;

  const files = readdirSync(PROFILE_DIR).filter((file) => file.endsWith(".csv"));

  for (const file of files) {
    const rows = parse(readFileSync(path.join(PROFILE_DIR, file), "utf8"), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    }) as Record<string, string>[];

    const source = sourceKeyFromFile(file);

    for (const row of rows) {
      const word = readCell(row, WORD_KEYS)?.toLowerCase();
      const level = normalizeLevel(readCell(row, LEVEL_KEYS) ?? "");
      if (!word || !level || levelIndex(level) < 0) continue;

      const current = map.get(word);
      if (!current || levelIndex(level) < levelIndex(current.level)) {
        map.set(word, {
          level,
          source,
          originalId: readCell(row, ID_KEYS),
        });
      }
    }
  }

  return map;
};

/**
 * English → Persian translations from Wiktionary (CC BY-SA 4.0), via the
 * Wiktextract data on kaikki.org. Wiktionary lists the meanings of a word
 * with the most common one first, so its first translation is a good
 * "learn this first" meaning ("lazy" → تنبل, "ghost" → روح).
 *
 * The repository contains a ready extract: content/data/wiktionary-en-fa.json
 * (English words with Persian translations, about 1 MB). To update it with
 * a newer Wiktionary, download the English dictionary (about 530 MB):
 *
 *   mkdir -p content/sources/wiktionary
 *   curl -L -o content/sources/wiktionary/kaikki.org-dictionary-English.jsonl.gz \
 *     https://kaikki.org/dictionary/English/kaikki.org-dictionary-English.jsonl.gz
 *   pnpm content:wiktionary
 *
 * Without both, openjam's meanings are used.
 */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";

export const WIKTIONARY_DIR = path.join(
  process.cwd(),
  "content",
  "sources",
  "wiktionary"
);
const SOURCE_FILES = [
  "raw-wiktextract-data.jsonl.gz",
  "raw-wiktextract-data.jsonl",
  "kaikki.org-dictionary-English.jsonl.gz",
  "kaikki.org-dictionary-English.jsonl",
];
/** The extract in the repository (Wiktionary content, CC BY-SA 4.0). */
export const EXTRACT = path.join(
  process.cwd(),
  "content",
  "data",
  "wiktionary-en-fa.json"
);

/** Meanings of one word, most common first. */
export type WiktionaryMeanings = { pos: string; fa: string[] }[];

const POS: Record<string, string> = {
  noun: "noun",
  verb: "verb",
  adj: "adjective",
  adv: "adverb",
  prep: "preposition",
  pron: "pronoun",
  conj: "conjunction",
  det: "determiner",
  num: "number",
  intj: "interjection",
};

const PERSIAN = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;

type Translation = {
  code?: string;
  lang_code?: string;
  word?: string;
  sense?: string;
};
type Entry = {
  word?: string;
  lang_code?: string;
  pos?: string;
  translations?: Translation[];
  senses?: { translations?: Translation[] }[];
};

const persianWords = (list: Translation[]) =>
  [
    ...new Set(
      list
        .filter((t) => (t.code ?? t.lang_code) === "fa" && t.word)
        .map((t) =>
          t
            .word!.replace(/\(.*?\)/g, "")
            // vowel marks are a reading aid, the app writes without them
            .replace(/[\u064B-\u0652\u0670]/g, "")
            .trim()
        )
        .filter((w) => PERSIAN.test(w) && !LATIN.test(w))
    ),
  ].slice(0, 4);

/** The Persian meanings of one Wiktextract entry, in Wiktionary's order. */
export const meaningsOfEntry = (entry: Entry): WiktionaryMeanings => {
  const pos = POS[entry.pos ?? ""] ?? entry.pos ?? "";
  // Each group gets a place: a sense's own translations its sense number,
  // the word's translation tables (they list the main meanings) their
  // table number. Sorted by place, the most common meaning comes first.
  const groups: { place: number; table: boolean; fa: string[] }[] = [];
  (entry.senses ?? []).forEach((sense, i) => {
    const fa = persianWords(sense.translations ?? []);
    if (fa.length) groups.push({ place: i, table: false, fa });
  });
  const bySense = new Map<string, Translation[]>();
  for (const t of entry.translations ?? []) {
    const key = t.sense ?? "";
    if (!bySense.has(key)) bySense.set(key, []);
    bySense.get(key)!.push(t);
  }
  [...bySense.values()].forEach((list, i) => {
    const fa = persianWords(list);
    if (fa.length) groups.push({ place: i, table: true, fa });
  });
  return groups
    .sort((a, b) => a.place - b.place || Number(b.table) - Number(a.table))
    .map(({ fa }) => ({ pos, fa }));
};

const sourceFile = () =>
  SOURCE_FILES.map((f) => path.join(WIKTIONARY_DIR, f)).find(existsSync);

/** Reads the big download and keeps only English words with Persian. */
export const buildExtract = async (file: string) => {
  const result: Record<string, WiktionaryMeanings> = {};
  const input = createReadStream(file);
  const lines = createInterface({
    input: file.endsWith(".gz") ? input.pipe(createGunzip()) : input,
    crlfDelay: Infinity,
  });
  let count = 0;
  for await (const line of lines) {
    // cheap checks first: most lines are other languages
    if (!/"lang_code":\s*"en"/.test(line)) continue;
    if (!/"(?:code|lang_code)":\s*"fa"/.test(line)) continue;
    let entry: Entry;
    try {
      entry = JSON.parse(line) as Entry;
    } catch {
      continue;
    }
    if (entry.lang_code !== "en" || !entry.word) continue;
    const meanings = meaningsOfEntry(entry);
    if (!meanings.length) continue;
    const key = entry.word.toLowerCase();
    (result[key] ??= []).push(...meanings);
    count++;
  }
  mkdirSync(path.dirname(EXTRACT), { recursive: true });
  writeFileSync(EXTRACT, JSON.stringify(result));
  console.log(
    `Wiktionary: ${count} entries with Persian translations saved to ${path.relative(process.cwd(), EXTRACT)}`
  );
  return result;
};

/**
 * english (lower case) → Persian meanings, most common first; empty if
 * there is no extract.
 */
export const loadWiktionary = async (): Promise<
  Map<string, WiktionaryMeanings>
> => {
  if (!existsSync(EXTRACT)) {
    console.log(
      "  Wiktionary: no extract, meanings use openjam's order (see scripts/import/wiktionary.ts)"
    );
    return new Map();
  }
  const data = JSON.parse(readFileSync(EXTRACT, "utf8")) as Record<
    string,
    WiktionaryMeanings
  >;
  return new Map(Object.entries(data));
};

/* pnpm content:wiktionary: rebuild the extract from the download */
if (process.argv[1]?.endsWith("wiktionary.ts")) {
  const file = sourceFile();
  if (!file) {
    console.error(
      "No download in content/sources/wiktionary/ (see the top of scripts/import/wiktionary.ts)."
    );
    process.exit(1);
  }
  void buildExtract(file);
}

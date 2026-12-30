/**
 * Second pair of eyes for the dictionary: a free AI model reads the Persian
 * meanings and names the ones that are wrong or unusual for learners. It
 * only writes suggestions; a person decides and copies the good ones to
 * content/meaning-overrides.csv.
 *
 *   pnpm content:check-meanings --level B1 [--limit 10] [--providers groq,nvidia]
 *
 * Reads content/generated/words.json (pnpm content:import first) and writes
 * content/generated/meaning-suggestions-<level>.jsonl; run again to continue.
 */
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { configuredProviders } from "../../lib/ai/providers";
import { askAi, memoryStore } from "../../lib/ai/router";
import { parseJson } from "../../lib/ai/json";
import type { Word } from "./openjam";
import { chunk } from "./rows";

const SIZE = 60;

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

type Suggestion = { word: string; pos: string; fa: string };

const SYSTEM = `You check an English–Persian word list for language learners.
Each line: number. word (part of speech) = Persian meaning.
Report ONLY words whose Persian meaning is wrong, is not the most common everyday meaning, is a long description instead of a translation, or has the wrong part of speech. Do not report meanings that are fine.
For each one give the best short Persian translation (1 to 3 words, two synonyms at most, separated by "، ").
Answer only with a JSON array: [{"word":"...","pos":"noun|verb|adjective|adverb|preposition|pronoun|conjunction","fa":"..."}]. Empty array if all are fine.`;

const main = async () => {
  const level = (arg("level") ?? "B1").toUpperCase();
  const limit = Number(arg("limit") ?? Infinity);
  const words = (
    JSON.parse(readFileSync("content/generated/words.json", "utf8")) as Word[]
  ).filter((w) => w.level === level && w.meaningSource !== "override");
  const file = path.join("content/generated", `meaning-suggestions-${level}.jsonl`);
  const done = new Set(
    existsSync(file)
      ? readFileSync(file, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((l) => (JSON.parse(l) as { first: string }).first)
      : []
  );
  // --providers groq,nvidia: which of the configured ones to use
  const only = arg("providers")?.split(",");
  const providers = configuredProviders().filter(
    (p) => !only || only.includes(p.id)
  );
  const store = memoryStore();
  let asked = 0;
  for (const part of chunk(words, SIZE)) {
    if (done.has(part[0].english)) continue;
    if (asked++ >= limit) break;
    const list = part
      .map((w, i) => `${i + 1}. ${w.english} (${w.partOfSpeech}) = ${w.meaningFa}`)
      .join("\n");
    for (let attempt = 0; attempt < 4; attempt++) {
      const result = await askAi({
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: list },
        ],
        providers,
        store,
        force: true,
      });
      const found = result.ok ? parseJson<Suggestion[]>(result.text) : null;
      if (Array.isArray(found)) {
        const known = new Set(part.map((w) => w.english));
        appendFileSync(
          file,
          JSON.stringify({
            first: part[0].english,
            found: found.filter((f) => known.has(f?.word) && f.fa),
          }) + "\n"
        );
        break;
      }
      const wait =
        !result.ok && result.kind === "limits"
          ? result.until.getTime() - Date.now()
          : 5000;
      if (wait > 5 * 60_000) {
        console.log("Limit reached, run again later.");
        return;
      }
      await new Promise((r) => setTimeout(r, Math.max(wait, 1000)));
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  console.log(`${level}: ${asked} requests, see ${file}`);
};

void main();

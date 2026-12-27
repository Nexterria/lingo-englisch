/**
 * Optional: Persian translations of the example sentences with Google
 * Cloud Translation (official API, needs your own API key and a Google
 * Cloud billing account; the first 500,000 characters each month are
 * free, see https://cloud.google.com/translate/pricing).
 *
 *   GOOGLE_TRANSLATE_API_KEY=...   in .env (local) or .env.docker (Pi)
 *
 * Translations are machine translations: they are stored with the source
 * "google-translate" and never count as checked. Every sentence is
 * translated only once and kept in .cache/translations/, so later imports
 * cost nothing. Without a key only the kept translations are used.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const CACHE = path.join(
  process.cwd(),
  ".cache",
  "translations",
  "google-en-fa.json"
);
const ENDPOINT = "https://translation.googleapis.com/language/translate/v2";
const BATCH = 100;

const readCache = (): Record<string, string> =>
  existsSync(CACHE)
    ? (JSON.parse(readFileSync(CACHE, "utf8")) as Record<string, string>)
    : {};

const writeCache = (cache: Record<string, string>) => {
  mkdirSync(path.dirname(CACHE), { recursive: true });
  writeFileSync(CACHE, JSON.stringify(cache));
};

/** Request body for one batch (exported for the test). */
export const requestBody = (sentences: string[]) => ({
  q: sentences,
  source: "en",
  target: "fa",
  format: "text",
});

/** Translations in the order of the request, or an error message. */
export const parseResponse = (json: unknown, count: number) => {
  const list = (
    json as { data?: { translations?: { translatedText?: string }[] } }
  )?.data?.translations;
  if (!Array.isArray(list) || list.length !== count)
    throw new Error(
      (json as { error?: { message?: string } })?.error?.message ??
        "unexpected answer from Google"
    );
  return list.map((t) => (t.translatedText ?? "").trim());
};

/**
 * english sentence → Persian translation for the given sentences. New
 * sentences are translated only if a key is set, up to maxChars characters
 * per run (default 400,000, below the free monthly amount).
 */
export const translateSentences = async (
  sentences: string[],
  {
    apiKey = process.env.GOOGLE_TRANSLATE_API_KEY,
    maxChars = Number(process.env.GOOGLE_TRANSLATE_MAX_CHARS ?? 400_000),
  } = {}
) => {
  const cache = readCache();
  const missing = [...new Set(sentences)].filter((s) => s && !cache[s]);

  if (apiKey && missing.length) {
    let budget = maxChars;
    const todo: string[] = [];
    for (const s of missing) {
      if (s.length > budget) break;
      budget -= s.length;
      todo.push(s);
    }
    let done = 0;
    try {
      for (let i = 0; i < todo.length; i += BATCH) {
        const batch = todo.slice(i, i + BATCH);
        const res = await fetch(
          `${ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(requestBody(batch)),
          }
        );
        const out = parseResponse(await res.json(), batch.length);
        batch.forEach((s, j) => {
          if (out[j]) cache[s] = out[j];
        });
        done += batch.length;
      }
    } catch (error) {
      console.log(
        `  Google Translate stopped: ${error instanceof Error ? error.message : error}`
      );
    }
    writeCache(cache);
    console.log(
      `  Google Translate: ${done} new example sentences translated` +
        (todo.length < missing.length
          ? `, ${missing.length - todo.length} left for the next run (character limit)`
          : "")
    );
  } else if (missing.length && !apiKey) {
    console.log(
      `  Google Translate: no API key, ${new Set(sentences).size - missing.length} kept translations used (see scripts/import/google-translate.ts)`
    );
  }

  return new Map(
    sentences.filter((s) => cache[s]).map((s) => [s, cache[s]] as const)
  );
};

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const CACHE_DIR = path.join(process.cwd(), ".cache", "sources");

/**
 * Downloads a file once and keeps it in .cache/sources/. Later runs use the
 * cached copy (works offline). Pass refresh=true to download again.
 */
export const fetchCached = async (
  url: string,
  file: string,
  refresh = false
): Promise<string> => {
  const target = path.join(CACHE_DIR, file);

  if (!refresh && existsSync(target)) return readFileSync(target, "utf8");

  mkdirSync(CACHE_DIR, { recursive: true });

  const response = await fetch(url, {
    headers: { "User-Agent": "lingo-englisch-importer" },
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);

  const text = await response.text();
  writeFileSync(target, text);
  return text;
};

/**
 * Everyday sentences for the lessons, written once by a free AI model
 * (lib/ai) and kept in content/data/ai-sentences.json. The file is
 * committed, so the import itself never asks an AI.
 *
 * Usage (keys only from the environment, see .env.docker.example):
 *   pnpm content:sentences                 all lessons with missing sentences
 *   pnpm content:sentences --level A1      only one level
 *   pnpm content:sentences --limit 50      at most 50 requests
 *   pnpm content:sentences --report        5 random sentences per level
 *   pnpm content:sentences --models a,b    other models than BEST_MODELS
 *
 * One request per lesson. Every sentence is checked by the rules of
 * known-words.ts; what fails is thrown away. Then the AI reads all new
 * sentences once more and sorts out the ones nobody would say; only
 * sentences that passed both get into the lessons. Run it again to fill gaps.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import { configuredProviders } from "../../lib/ai/providers";
import { askAi, memoryStore, type ChatTurn } from "../../lib/ai/router";
import { parseGrammarCsv } from "../../lib/grammar-content";
import { TOPICS } from "../../lib/topics";
import { normalizePersian } from "../../lib/validation";
import { buildGlossary } from "./glossary";
import {
  checkSentence,
  MAX_SENTENCE_WORDS,
  sentenceLength,
  usesNewWord,
  type LessonVocabulary,
  type Lexicon,
} from "./known-words";
import {
  loadWords,
  planLessons,
  planVocabularies,
  type LessonPlan,
  type Word,
} from "./openjam";
import { loadOwnLessons } from "./own-lessons";
import {
  chunk,
  levelIndex,
  LEVELS,
  MAX_WORDS_PER_TOPIC,
  WORDS_PER_LESSON,
} from "./rows";
import type { SentencePair } from "./tatoeba";

const FILE = path.join(process.cwd(), "content", "data", "ai-sentences.json");
const PER_WORD = 2;
const PAUSE_MS = 2000;
/** Limits per minute are waited for; longer ones end the run. */
const MAX_WAIT_MS = 5 * 60_000;
const MAX_ATTEMPTS = 4;
/** Known words in one request; free models only read short texts. */
const MAX_KNOWN = 900;
/** Sentences per request in the second reading. */
const REVIEW_SIZE = 40;
/**
 * Compared on 2026-12-29: of the free models only these wrote natural
 * English and correct Persian. Each has its own free limit (500 requests a
 * day). Other models are used if there is no key for them.
 */
const BEST_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

export type AiSentence = {
  en: string;
  fa: string;
  model: string;
  /** passed the second reading (by the AI, not by a person) */
  reread?: true;
};
/** "bath::A1" → its sentences */
export type AiSentences = Record<string, AiSentence[]>;

export const sentenceKey = (word: string, level: string) =>
  `${word.toLowerCase()}::${level}`;

export const readAiSentences = (file = FILE): AiSentences =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};

const save = (data: AiSentences) => {
  const sorted = Object.fromEntries(
    Object.entries(data).sort(([a], [b]) => (a < b ? -1 : 1))
  );
  // first a copy, so an interrupted run never leaves half a file
  writeFileSync(`${FILE}.tmp`, `${JSON.stringify(sorted, null, 1)}\n`);
  renameSync(`${FILE}.tmp`, FILE);
};

/** The cache as sentence pairs for the lessons. */
export const aiPairs = (data: AiSentences): SentencePair[] =>
  Object.entries(data).flatMap(([key, list]) =>
    list
      .filter((s) => s.reread)
      .map(({ en, fa }) => ({
        en,
        fa,
        level: key.split("::")[1],
        origin: "ai" as const,
        source: "KI-generiert, ungeprüft",
        id: `ai:${key}:${en}`,
      }))
  );

/* ---------- checking an answer ---------- */

const PERSIAN_ONLY = /^[؀-ۿ‌\s.,!?:«»()0-9…-]+$/;

/** Spoken forms; the lessons use the written ones (خانه, دارد, او …). */
const SPOKEN = new Set(
  `خونه خونم خونمون اون اونا اونجا یه داره می‌خواد می‌ره می‌شه می‌گه
  می‌تونم می‌تونی می‌تونه می‌تونیم می‌خوام می‌خوای می‌رم می‌گم می‌دونم می‌دونی
  میشه میره میگه میخوام واسه بهم بهت دیگه کجاس چیه کیه اینه مهمه
  نیس آروم بیرونه خوبه گرمه سرده ایشون همدیگه نون آسمون مهمون`.split(/\s+/)
);
const isSpoken = (fa: string) =>
  fa.split(/[\s.,!?:«»()؟،؛]+/).some((w) => SPOKEN.has(w) || /‌ست$/.test(w));

/** The JSON list in the answer, also inside ``` or a sentence. */
export const parseAnswer = (text: string): Record<string, unknown>[] => {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end <= start) return [];
  try {
    const data: unknown = JSON.parse(text.slice(start, end + 1));
    return Array.isArray(data)
      ? data.filter((x) => !!x && typeof x === "object")
      : [];
  } catch {
    return [];
  }
};

type Reason =
  | "format"
  | "word"
  | "unknown"
  | "length"
  | "grammar"
  | "persian"
  | "duplicate";

/** Why a sentence of the answer can't be used, or null if it is fine. */
export const rejectReason = (
  { en, fa }: { en: string; fa: string },
  word: { english: string; forms: string[] },
  level: string,
  vocabulary: LessonVocabulary,
  lexicon: Lexicon,
  used: Set<string>
): Reason | null => {
  if (!/^[A-Z0-9][^\n؀-ۿ]*[.!?]$/.test(en) || sentenceLength(en) < 3)
    return "format";
  if (!fa || !/[؀-ۿ]/.test(fa) || !PERSIAN_ONLY.test(fa) || isSpoken(fa))
    return "persian";
  if (used.has(en.toLowerCase())) return "duplicate";
  const forms = new Set(
    [word.english, ...word.forms].map((f) => f.toLowerCase())
  );
  if (!usesNewWord(en, forms)) return "word";
  const check = checkSentence(en, level, vocabulary, lexicon);
  if (check.unknown.length) return "unknown";
  if (check.tooLong) return "length";
  if (check.hardGrammar) return "grammar";
  return check.ok ? null : "word";
};

/* ---------- the request ---------- */

const STYLE: Record<string, string> = {
  A1: "simple main clauses in the present simple, questions with do/does/where/what, can, would like",
  A2: "main clauses, also with time expressions, past simple, going to and will",
  B1: "also subordinate clauses with because, when, if; present perfect; should, must",
  B2: "longer connected sentences, also passive and reported speech",
  C1: "longer connected, precise sentences as adults say them at work and in discussions",
};

export const buildMessages = (
  plan: Pick<LessonPlan, "level" | "category">,
  ask: Pick<Word, "english" | "meaningFa">[],
  known: string[],
  grammar: string[]
): ChatTurn[] => {
  const max = MAX_SENTENCE_WORDS[plan.level];
  return [
    {
      role: "system",
      content: `You write practice sentences for Persian speakers who learn English. Answer with pure JSON only, no comments:
[{"word": "bath", "en": "I take a bath every evening.", "fa": "هر شب حمام می‌کنم."}]

Rules:
- Write ${PER_WORD} short, natural sentences per new word that people really say in daily life (home, shopping, travel, work, health, family, school). Imagine who says it to whom, and when. If nobody would say it, do not write it.
- Correct, idiomatic English with all articles: "I like apples", "I have a house", never "I like apple", "I have house".
- Use ONLY words from the known word list, the new words and basic function words (I, you, the, in, and, very, always, today …). Forms of these words are fine (needs, needed). Every sentence must contain the new word it is for and reuse known words. If you are not sure that a word is on the list, do not use it.
- At most ${max} words per sentence, at least 3.
- Level ${plan.level}: ${STYLE[plan.level]}. Use only grammar the learner has seen so far: ${grammar.join("; ")}.
- The sentences are for practising sentence building, so they should be useful to say yourself: asking, answering, describing your day, your family, your work, your plans. Vary the beginnings.
- Wrong examples, because nobody says them: "I need a neck.", "The leg is new.", "The day is today.", "Home is here.", "I have a need.", "You learn reading."
- Use a new word in its most common everyday way; the Persian meaning in brackets is only a hint and can be a rare one. If a new word is a name or has no everyday use, leave it out.
- "fa": a natural, correct Persian (Farsi) translation, not word-for-word, in Persian script only. Everyday words, but standard written forms: خانه، است، دارد، می‌خواهد، او، یک, never the spoken خونه، ـه، داره، می‌خواد، اون، یه. Leave out من / تو and آیا where they sound stiff.`,
    },
    {
      role: "user",
      content: `Topic: ${TOPICS[plan.category]?.de ?? "Alltag"}
New words: ${ask.map((w) => `${w.english} (${w.meaningFa})`).join("; ")}
Known words: ${known.join(", ")}`,
    },
  ];
};

export const buildReview = (list: { en: string; fa: string }[]): ChatTurn[] => [
  {
    role: "system",
    content: `You are a strict editor of an English course for Persian speakers. You get numbered sentences with their Persian translation. Find the bad ones:
- nobody would say it in real life, it is pointless or strange ("The day is today.", "I need a neck.", "The leg is new.", "I have a need.")
- the English is wrong or unidiomatic, or an article is missing
- the Persian is wrong, unnatural, colloquially spelled (خونه، داره، اون) or does not mean the same
- offensive, sexual or violent content
Simple beginner sentences are fine if they are natural.
Answer with pure JSON only: the list of the numbers of the bad sentences, e.g. [3, 17]. If all are good: []`,
  },
  {
    role: "user",
    content: list.map((s, i) => `${i + 1}. ${s.en} = ${s.fa}`).join("\n"),
  },
];

/** The numbers in the answer, or null if it is no list of numbers. */
export const parseReview = (text: string, size: number) => {
  const match = text.match(/\[[\d\s,]*\]/);
  if (!match) return null;
  const numbers = JSON.parse(match[0].replace(/,\s*\]/, "]")) as number[];
  return numbers.every((n) => n >= 1 && n <= size) ? new Set(numbers) : null;
};

/* ---------- the run ---------- */

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const printReport = (data: AiSentences) => {
  for (const level of LEVELS) {
    const all = Object.entries(data)
      .filter(([key]) => key.endsWith(`::${level}`))
      .flatMap(([, list]) => list);
    if (all.length === 0) continue;
    console.log(`\n${level}: ${all.length} sentences`);
    for (let i = 0; i < 5 && all.length > 0; i++) {
      const [s] = all.splice(Math.floor(Math.random() * all.length), 1);
      console.log(`  ${s.en} = ${s.fa}`);
    }
  }
};

const main = async () => {
  const data = readAiSentences();
  if (process.argv.includes("--report")) return printReport(data);

  const configured = configuredProviders();
  const withModels = (models: string[]) =>
    configured
      .map((p) => ({
        ...p,
        models: p.models.filter((m) => models.includes(m)),
      }))
      .filter((p) => p.models.length > 0);
  const chosen = arg("models")?.split(",");
  const best = chosen
    ? withModels(chosen)
    : configured
        .filter((p) => p.id === "gemini")
        .map((p) => ({ ...p, models: BEST_MODELS }));
  const providers = best.length || chosen ? best : configured;
  if (providers.length === 0) {
    console.log(
      "No AI key set (or unknown --models), nothing to do. The lessons use the cache and the patterns."
    );
    return;
  }
  const only = arg("level")?.toUpperCase();
  if (only && levelIndex(only) < 0)
    throw new Error(`--level must be one of ${LEVELS.join(", ")}`);
  const limit = Number(arg("limit") ?? Infinity);

  const words = await loadWords("C1", false);
  const glossary = await buildGlossary(false);
  const lexicon: Lexicon = {
    dictionary: new Set([
      ...glossary.entries.map((e) => e.term),
      ...glossary.forms.map((f) => f.form),
    ]),
    headwords: new Set(words.map((w) => w.english)),
  };
  const plans = planLessons(words, {
    wordsPerLesson: WORDS_PER_LESSON,
    maxWordsPerTopic: MAX_WORDS_PER_TOPIC,
  });
  const vocabularies = planVocabularies(plans, loadOwnLessons());
  const byRank = [...words].sort((a, b) => a.rank - b.rank);
  const topics = parseGrammarCsv(
    readFileSync(path.join(process.cwd(), "content", "grammar.csv"), "utf8")
  )
    .map(({ record }) => record)
    .filter((r) => r.kind === "topic");

  const used = new Set(
    Object.values(data).flatMap((list) => list.map((s) => s.en.toLowerCase()))
  );
  const claimed = new Set<string>();
  const store = memoryStore();
  const rejected: Partial<Record<Reason, number>> = {};
  const ask = async (messages: ChatTurn[]) => {
    requests++;
    for (let attempt = 1; ; attempt++) {
      const result = await askAi({
        messages,
        providers,
        store,
        force: attempt > 1,
      });
      // overloaded or too slow: try again a bit later
      if (!result.ok && result.kind === "failed" && attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 8000);
        continue;
      }
      const wait =
        !result.ok && result.kind === "limits"
          ? result.until.getTime() - Date.now()
          : Infinity; // an answer or an error: nothing to wait for
      if (wait > MAX_WAIT_MS) {
        if (!result.ok && result.kind === "limits")
          console.log(
            `All limits reached until ${result.until.toISOString()}. Run the command again later, it continues here.`
          );
        return result;
      }
      await sleep(Math.max(PAUSE_MS, wait));
    }
  };
  let requests = 0;
  let added = 0;
  let limited = false;
  let failures = 0;

  // The second reading, as soon as `atLeast` new sentences are waiting.
  let read = 0;
  let removed = 0;
  const reread = async (atLeast: number) => {
    const waiting = Object.entries(data).flatMap(([key, list]) =>
      list.filter((s) => !s.reread).map((sentence) => ({ key, sentence }))
    );
    for (const part of chunk(waiting, REVIEW_SIZE)) {
      if (limited || part.length < atLeast) return;
      const result = await ask(buildReview(part.map((p) => p.sentence)));
      if (!result.ok) {
        limited = result.kind === "limits";
        return;
      }
      await sleep(PAUSE_MS);
      const bad = parseReview(result.text, part.length);
      if (!bad) continue; // read again later
      part.forEach(({ key, sentence }, i) => {
        read++;
        if (!bad.has(i + 1)) sentence.reread = true;
        else {
          console.log(`    removed: ${sentence.en} = ${sentence.fa}`);
          data[key] = data[key].filter((s) => s !== sentence);
          if (data[key].length === 0) delete data[key];
          removed++;
        }
      });
      save(data);
    }
  };

  for (const plan of plans) {
    await reread(REVIEW_SIZE);
    if (limited || requests >= limit) break;
    if (only && plan.level !== only) continue;
    const vocabulary = vocabularies.get(plan)!;
    // Words without a sentence that fits this lesson and is still free: the
    // basic words come twice and need other sentences the second time.
    const missing = plan.words.filter((w) => {
      const free = (data[sentenceKey(w.english, plan.level)] ?? []).filter(
        (s) =>
          !claimed.has(s.en) &&
          checkSentence(s.en, plan.level, vocabulary, lexicon).ok
      );
      free.slice(0, PER_WORD).forEach((s) => claimed.add(s.en));
      return free.length === 0;
    });
    if (missing.length === 0) continue;

    const known = byRank
      .filter((w) => vocabulary.known.has(w.english) && !missing.includes(w))
      .slice(0, MAX_KNOWN)
      .map((w) => w.english);
    const grammar = topics
      .filter((t) => levelIndex(t.level ?? "") <= levelIndex(plan.level))
      .map((t) => t.title_en ?? "");
    const messages = buildMessages(plan, missing, known, grammar);

    const result = await ask(messages);
    if (!result.ok) {
      if (result.kind === "limits") {
        limited = true;
        break;
      }
      if (result.kind === "failed")
        console.warn(
          `  ${plan.level} ${plan.lesson}: ${result.reasons.map((r) => `${r.provider} ${r.detail}`).join(", ")}`
        );
      if (++failures >= 5) {
        console.warn("5 requests failed in a row, stopping.");
        break;
      }
      await sleep(30_000);
      continue;
    }
    failures = 0;

    const byWord = new Map(missing.map((w) => [w.english.toLowerCase(), w]));
    let good = 0;
    for (const item of parseAnswer(result.text)) {
      const word = byWord.get(String(item.word ?? "").toLowerCase());
      const en = String(item.en ?? "")
        .replaceAll("’", "'")
        .trim();
      const fa = normalizePersian(String(item.fa ?? ""));
      const reason = word
        ? rejectReason({ en, fa }, word, plan.level, vocabulary, lexicon, used)
        : "word";
      if (!word || reason) {
        rejected[reason ?? "word"] = (rejected[reason ?? "word"] ?? 0) + 1;
        continue;
      }
      used.add(en.toLowerCase());
      claimed.add(en);
      (data[sentenceKey(word.english, plan.level)] ??= []).push({
        en,
        fa,
        model: result.model,
      });
      good++;
    }
    added += good;
    save(data);
    console.log(
      `  ${plan.level} ${plan.lesson}: ${good} sentences (${result.model})`
    );
    await sleep(PAUSE_MS);
  }

  await reread(1);

  console.log(`Second reading: ${read} sentences, ${removed} removed.`);
  console.log(
    `Done: ${requests} requests, ${added} new sentences, rejected: ${JSON.stringify(rejected)}`
  );
  printReport(data);
};

if (process.argv[1]?.endsWith("ai-sentences.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });

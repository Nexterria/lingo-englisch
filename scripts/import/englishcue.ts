/**
 * Grammar and phrase lessons from EnglishCue open datasets (CC BY 4.0,
 * "EnglishCue (englishcue.app), CC BY 4.0"): irregular verbs, phrasal verbs,
 * idioms and collocations.
 */
import { parse } from "csv-parse/sync";

import { fetchCached } from "./fetch";
import {
  chunk,
  escapeRegExp,
  levelIndex,
  pickOthers,
  type ExerciseRow,
} from "./rows";

const BASE = "https://englishcue.app/datasets";

const load = async <T>(name: string, refresh: boolean) =>
  parse(
    await fetchCached(`${BASE}/${name}.csv`, `englishcue-${name}.csv`, refresh),
    {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    }
  ) as T[];

const validLevel = (level: string | undefined, max: string) =>
  !!level && levelIndex(level) >= 0 && levelIndex(level) <= levelIndex(max);

const byLevel = <T extends { level: string }>(items: T[]) => {
  const map = new Map<string, T[]>();
  for (const item of items) {
    if (!map.has(item.level)) map.set(item.level, []);
    map.get(item.level)!.push(item);
  }
  return [...map.entries()].sort((a, b) => levelIndex(a[0]) - levelIndex(b[0]));
};

const blank = (sentence: string, phrase: string) => {
  const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "i");
  return re.test(sentence) ? sentence.replace(re, "___") : null;
};

/* ---------- irregular verbs ---------- */

type VerbRow = {
  verb: string;
  third_person: string;
  past_simple: string;
  past_participle: string;
  ing_form: string;
  irregular: string;
  level: string;
  meaning: string;
};

/** A typical learner mistake ("goed", "eated") as a wrong answer. */
const regularPast = (verb: string) =>
  verb.length > 3 && verb.endsWith("e") ? `${verb}d` : `${verb}ed`;

export const buildVerbRows = async (
  course: string,
  maxLevel: string,
  refresh: boolean
) => {
  const verbs = (await load<VerbRow>("english-verb-forms", refresh)).filter(
    (v) => /^(true|yes|1)$/i.test(v.irregular) && validLevel(v.level, maxLevel)
  );
  const rows: ExerciseRow[] = [];

  for (const [level, list] of byLevel(verbs)) {
    const unit = {
      course,
      level,
      unit: "Grammatik: Unregelmäßige Verben",
      unit_description: "افعال بی‌قاعده · Simple Past und Past Participle",
      unit_icon: "🔁",
    };

    chunk(list, 5).forEach((lessonVerbs, li) => {
      const lesson = `${li + 1}. ${lessonVerbs.map((v) => v.verb).join(", ")}`;

      for (const v of lessonVerbs) {
        const past = v.past_simple.split("/")[0].trim();
        const participle = v.past_participle.split("/")[0].trim();
        const explanation = `فعل بی‌قاعده: ${v.verb} – ${v.past_simple} – ${v.past_participle}. معنی: ${v.meaning}`;

        const pastWrong = [
          regularPast(v.verb),
          participle,
          v.third_person,
        ].filter((w) => w && w !== past);
        if (pastWrong.length)
          rows.push({
            ...unit,
            lesson,
            type: "SELECT",
            question: `Simple Past von „${v.verb}“?`,
            answer: past,
            wrong: [...new Set(pastWrong)].slice(0, 3),
            explanation_fa: explanation,
          });

        const ppWrong = [regularPast(v.verb), v.ing_form, past].filter(
          (w) => w && w !== participle
        );
        if (ppWrong.length)
          rows.push({
            ...unit,
            lesson,
            type: "SELECT",
            question: `Past Participle (3. Form) von „${v.verb}“?`,
            answer: participle,
            wrong: [...new Set(ppWrong)].slice(0, 3),
            explanation_fa: explanation,
          });
      }
    });
  }
  return rows;
};

/* ---------- phrasal verbs, idioms, collocations ---------- */

type PhraseItem = {
  level: string;
  phrase: string;
  meaning: string;
  example: string;
  extra?: string;
};

const buildPhraseRows = (
  items: PhraseItem[],
  course: string,
  unitInfo: { unit: string; unit_description: string; unit_icon: string },
  perLesson: number
) => {
  const rows: ExerciseRow[] = [];

  // One sense per phrase: two senses of "get up" in one lesson would make
  // the other sense look like a wrong answer.
  const seen = new Set<string>();
  const unique = items.filter((p) => {
    const key = p.phrase.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (const [level, list] of byLevel(unique)) {
    const unit = { course, level, ...unitInfo };

    chunk(list, perLesson).forEach((lessonItems, li) => {
      const lesson = `${li + 1}. ${lessonItems.map((p) => p.phrase).join(", ")}`;
      const pool = lessonItems.length >= 3 ? lessonItems : list;

      lessonItems.forEach((p, i) => {
        const explanation = `${p.phrase}: ${p.meaning}. Example: ${p.example}${p.extra ? ` (${p.extra})` : ""}`;

        const others = pickOthers(pool, p, 3, i).filter(
          (o) => o.meaning !== p.meaning
        );
        if (others.length)
          rows.push({
            ...unit,
            lesson,
            type: "SELECT",
            question: `Was bedeutet „${p.phrase}“?`,
            answer: p.meaning,
            wrong: others.map((o) => o.meaning),
            explanation_fa: explanation,
          });

        const gap = blank(p.example, p.phrase);
        const gapOthers = pickOthers(pool, p, 3, i + 1)
          .map((o) => o.phrase)
          .filter(
            (phrase, k, all) => phrase !== p.phrase && all.indexOf(phrase) === k
          );
        if (gap && gapOthers.length)
          rows.push({
            ...unit,
            lesson,
            type: "SELECT",
            question: `Fülle die Lücke: ${gap}`,
            answer: p.phrase,
            wrong: gapOthers,
            explanation_fa: explanation,
          });
      });
    });
  }
  return rows;
};

export const buildPhrasalVerbRows = async (
  course: string,
  maxLevel: string,
  refresh: boolean
) => {
  const rows = await load<{
    phrasal_verb: string;
    level: string;
    type: string;
    meaning: string;
    synonyms: string;
    example: string;
  }>("english-phrasal-verbs", refresh);

  return buildPhraseRows(
    rows
      .filter((r) => validLevel(r.level, maxLevel) && r.meaning)
      .map((r) => ({
        level: r.level,
        phrase: r.phrasal_verb,
        meaning: r.meaning,
        example: r.example,
        extra: r.synonyms ? `≈ ${r.synonyms}` : undefined,
      })),
    course,
    {
      unit: "Phrasal Verbs",
      unit_description: "فعل‌های دوکلمه‌ای مثل get up و look for",
      unit_icon: "🧩",
    },
    5
  );
};

export const buildIdiomRows = async (
  course: string,
  maxLevel: string,
  refresh: boolean
) => {
  const rows = await load<{
    idiom: string;
    meaning: string;
    level: string;
    register: string;
    example: string;
  }>("english-idioms", refresh);

  return buildPhraseRows(
    rows
      .filter((r) => validLevel(r.level, maxLevel) && r.meaning)
      .map((r) => ({
        level: r.level,
        phrase: r.idiom,
        meaning: r.meaning,
        example: r.example,
        extra: r.register || undefined,
      })),
    course,
    {
      unit: "Redewendungen (Idioms)",
      unit_description: "اصطلاحات رایج انگلیسی",
      unit_icon: "💬",
    },
    5
  );
};

export const buildCollocationRows = async (
  course: string,
  maxLevel: string,
  refresh: boolean
) => {
  const rows = await load<{
    headword: string;
    level: string;
    collocation: string;
    meaning: string;
    example: string;
  }>("english-collocations", refresh);

  return buildPhraseRows(
    rows
      .filter((r) => validLevel(r.level, maxLevel) && r.meaning)
      .map((r) => ({
        level: r.level,
        phrase: r.collocation,
        meaning: r.meaning,
        example: r.example,
        extra: r.headword,
      })),
    course,
    {
      unit: "Kollokationen",
      unit_description: "ترکیب‌های رایج کلمات مثل make a decision",
      unit_icon: "🔗",
    },
    5
  );
};

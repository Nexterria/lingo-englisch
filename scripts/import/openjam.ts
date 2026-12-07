/**
 * Vocabulary lessons from openjam (MIT): English words with CEFR level,
 * Persian meaning, IPA, US audio and topic. Levels are taken from the
 * CEFR-J Vocabulary Profile where the word is listed there.
 */
import { parse } from "csv-parse/sync";

import { emojiFor } from "./emoji";
import { fetchCached } from "./fetch";
import {
  chunk,
  escapeRegExp,
  levelIndex,
  option,
  pickOthers,
  type ExerciseRow,
} from "./rows";
import { TOPIC_ORDER, TOPICS } from "../../lib/topics";

const OPENJAM_TAG = "v0.8.1";
const OPENJAM = `https://raw.githubusercontent.com/amirj4m/openjam/${OPENJAM_TAG}/data/json`;
const CEFRJ =
  "https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/cefrj-vocabulary-profile-1.5.csv";

type OjSense = {
  id: string;
  part_of_speech: string;
  sense_order: number;
  definition_en: string;
  example_en: string | null;
};
type OjWord = {
  id: string;
  english: string;
  frequency_rank: number | null;
  level: string;
  senses: OjSense[];
};
type OjTranslation = {
  sense_id: string;
  meaning: string;
  example: string | null;
};
type OjPhonetic = {
  word_id: string;
  ipa: string | null;
  audio_url: string | null;
};
type OjCategory = { id: string; slug: string };
type OjWordCategory = { word_id: string; category_id: string };
type OjForm = { form: string; word_id: string };

export type Word = {
  english: string;
  level: string;
  category: string;
  partOfSpeech: string;
  ipa: string | null;
  audioUrl: string | null;
  meaningFa: string;
  definitionEn: string;
  exampleEn: string | null;
  exampleFa: string | null;
  emoji: string | null;
  rank: number;
  forms: string[];
};

const POS_FA: Record<string, string> = {
  noun: "اسم",
  verb: "فعل",
  adjective: "صفت",
  adverb: "قید",
};

const json = async <T>(file: string, refresh: boolean) =>
  JSON.parse(
    await fetchCached(
      `${OPENJAM}/${file}`,
      `openjam-${OPENJAM_TAG}-${file}`,
      refresh
    )
  ) as T;

export const loadCefrj = async (refresh: boolean) => {
  const rows = parse(
    await fetchCached(CEFRJ, "cefrj-vocabulary-profile-1.5.csv", refresh),
    {
      columns: true,
      skip_empty_lines: true,
    }
  ) as { headword: string; CEFR: string }[];

  const levels = new Map<string, string>();
  for (const row of rows)
    for (const head of row.headword.split("/")) {
      const key = head.trim().toLowerCase();
      const current = levels.get(key);
      // keep the lowest level if a word appears more than once
      if (!current || levelIndex(row.CEFR) < levelIndex(current))
        levels.set(key, row.CEFR);
    }
  return levels;
};

export const loadWords = async (maxLevel: string, refresh: boolean) => {
  const [
    words,
    translations,
    phonetics,
    categories,
    wordCategories,
    forms,
    cefrj,
  ] = await Promise.all([
    json<OjWord[]>("words_en.json", refresh),
    json<OjTranslation[]>("translations_fa.json", refresh),
    json<OjPhonetic[]>("phonetics.json", refresh),
    json<OjCategory[]>("categories.json", refresh),
    json<OjWordCategory[]>("word_categories.json", refresh),
    json<OjForm[]>("word_forms.json", refresh),
    loadCefrj(refresh),
  ]);

  const faBySense = new Map(translations.map((t) => [t.sense_id, t]));
  const phonBy = new Map(phonetics.map((p) => [p.word_id, p]));
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));
  const catsBy = new Map<string, Set<string>>();
  for (const wc of wordCategories) {
    const slug = slugById.get(wc.category_id);
    if (!slug) continue;
    if (!catsBy.has(wc.word_id)) catsBy.set(wc.word_id, new Set());
    catsBy.get(wc.word_id)!.add(slug);
  }
  const formsBy = new Map<string, string[]>();
  for (const f of forms) {
    if (!formsBy.has(f.word_id)) formsBy.set(f.word_id, []);
    formsBy.get(f.word_id)!.push(f.form);
  }

  const result: Word[] = [];

  for (const w of words) {
    const sense = [...w.senses].sort(
      (a, b) => a.sense_order - b.sense_order
    )[0];
    if (!sense) continue;
    const fa = faBySense.get(sense.id);
    if (!fa?.meaning) continue;

    const level = cefrj.get(w.english.toLowerCase()) ?? w.level;
    if (levelIndex(level) < 0 || levelIndex(level) > levelIndex(maxLevel))
      continue;

    // most specific topic first (TOPIC_ORDER ends with the general ones)
    const cats = catsBy.get(w.id) ?? new Set<string>();
    const category = TOPIC_ORDER.find((slug) => cats.has(slug)) ?? "abstract";

    const phon = phonBy.get(w.id);
    result.push({
      english: w.english,
      level,
      category,
      partOfSpeech: sense.part_of_speech,
      ipa: phon?.ipa ?? null,
      audioUrl: phon?.audio_url ?? null,
      meaningFa: fa.meaning,
      definitionEn: sense.definition_en,
      exampleEn: sense.example_en,
      exampleFa: fa.example,
      emoji:
        sense.part_of_speech === "noun" && TOPICS[category]?.concrete
          ? emojiFor(w.english)
          : null,
      rank: w.frequency_rank ?? 999_999,
      forms: formsBy.get(w.id) ?? [],
    });
  }

  return result;
};

const explanation = (w: Word) => {
  const ipa = w.ipa ? ` /${w.ipa}/` : "";
  const pos = POS_FA[w.partOfSpeech] ? ` (${POS_FA[w.partOfSpeech]})` : "";
  const example = w.exampleEn ? ` مثال: ${w.exampleEn}` : "";
  return `«${w.english}»${ipa}${pos} یعنی: ${w.meaningFa}.${example}`;
};

/** Finds the word (or one of its forms) in the example and blanks it. */
const gapSentence = (w: Word) => {
  if (!w.exampleEn) return null;
  for (const form of [w.english, ...w.forms].sort(
    (a, b) => b.length - a.length
  )) {
    const re = new RegExp(`\\b${escapeRegExp(form)}\\b`, "i");
    const match = w.exampleEn.match(re);
    if (match)
      return { sentence: w.exampleEn.replace(re, "___"), answer: match[0] };
  }
  return null;
};

export const buildVocabularyRows = (
  words: Word[],
  {
    course,
    wordsPerLesson,
    maxWordsPerTopic,
  }: {
    course: string;
    wordsPerLesson: number;
    maxWordsPerTopic: number;
  }
) => {
  const rows: ExerciseRow[] = [];

  const groups = new Map<string, Word[]>();
  for (const w of words) {
    const key = `${w.level}::${w.category}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(w);
  }

  const keys = [...groups.keys()].sort((a, b) => {
    const [la, ca] = a.split("::");
    const [lb, cb] = b.split("::");
    return (
      levelIndex(la) - levelIndex(lb) ||
      TOPIC_ORDER.indexOf(ca) - TOPIC_ORDER.indexOf(cb)
    );
  });

  for (const key of keys) {
    const [level, category] = key.split("::");
    const topic = TOPICS[category];
    const list = groups
      .get(key)!
      .sort((a, b) => a.rank - b.rank)
      .slice(0, maxWordsPerTopic);
    if (list.length < 2) continue;

    const unit = {
      course,
      level,
      unit: `Wortschatz: ${topic.de}`,
      unit_description: `${topic.fa} · ${list.length} Wörter`,
      unit_icon: topic.icon,
    };

    chunk(list, wordsPerLesson).forEach((lessonWords, li) => {
      // a lesson needs at least 2 words for answer choices; merge a short tail
      const pool =
        lessonWords.length >= 3
          ? lessonWords
          : list.slice(-Math.max(3, lessonWords.length));
      const lesson = `${li + 1}. ${lessonWords.map((w) => w.english).join(", ")}`;
      const opt = (w: Word) =>
        option(w.english, w.emoji ? `emoji:${w.emoji}` : null, w.audioUrl);

      // 1) Persian meaning -> English word
      lessonWords.forEach((w, i) => {
        const others = pickOthers(pool, w, 3, i);
        if (others.length === 0) return;
        rows.push({
          ...unit,
          lesson,
          type: "SELECT",
          question: `Welches Wort bedeutet „${w.meaningFa}“?`,
          answer: opt(w),
          wrong: others.map(opt),
          explanation_fa: explanation(w),
        });
      });

      // 2) English word -> Persian meaning
      lessonWords.forEach((w, i) => {
        const others = pickOthers(pool, w, 3, i + 1).filter(
          (o) => o.meaningFa !== w.meaningFa
        );
        if (others.length === 0) return;
        rows.push({
          ...unit,
          lesson,
          type: "ASSIST",
          question: w.english,
          answer: w.meaningFa,
          wrong: others.map((o) => o.meaningFa),
          explanation_fa: explanation(w),
        });
      });

      // 3) Gap in the example sentence
      lessonWords.forEach((w, i) => {
        const gap = gapSentence(w);
        if (!gap) return;
        const others = pickOthers(
          list.filter((o) => o.partOfSpeech === w.partOfSpeech),
          w,
          3,
          i + 2
        )
          .map((o) => o.english)
          .filter((text) => text.toLowerCase() !== gap.answer.toLowerCase());
        if (others.length === 0) return;
        rows.push({
          ...unit,
          lesson,
          type: "SELECT",
          question: `Fülle die Lücke: ${gap.sentence}`,
          answer: gap.answer,
          wrong: others,
          explanation_fa: explanation(w),
        });
      });

      const typeWord = lessonWords.find(
        (w) => !/[|;]/.test(w.english) && !!w.meaningFa
      );
      if (typeWord) {
        rows.push({
          ...unit,
          lesson,
          type: "TYPE",
          question: `Schreibe auf Englisch: „${typeWord.meaningFa}“`,
          answer: typeWord.english,
          wrong: [],
          explanation_fa: explanation(typeWord),
        });
      }

      const listenWord = lessonWords.find((w) => !!w.meaningFa);
      if (listenWord) {
        const listenOthers = pickOthers(pool, listenWord, 3, 5).filter(
          (other) => other.meaningFa !== listenWord.meaningFa
        );
        if (listenOthers.length > 0) {
          rows.push({
            ...unit,
            lesson,
            type: "LISTEN",
            question: listenWord.meaningFa,
            answer: opt(listenWord),
            wrong: listenOthers.map(opt),
            explanation_fa: explanation(listenWord),
          });
        }
      }

      const matchWords = lessonWords
        .filter((w) => !/[;=|]/.test(w.english + w.meaningFa))
        .slice(0, 5);
      if (matchWords.length >= 4) {
        rows.push({
          ...unit,
          lesson,
          type: "MATCH",
          question:
            "Ordne die englischen Wörter ihren persischen Bedeutungen zu.",
          answer: matchWords
            .map((w) => `${w.english}=${w.meaningFa}`)
            .join(";"),
          wrong: [],
        });
      }

      const orderWord = lessonWords.find((w) => {
        const count = w.exampleEn?.trim().split(/\s+/).length ?? 0;
        return count >= 3 && count <= 8;
      });
      // openjam's Persian examples are not translations of the English
      // ones, so the word and its meaning are the hint instead.
      if (orderWord?.exampleEn) {
        const sentenceTokens = new Set(
          orderWord.exampleEn.toLowerCase().split(/\s+/)
        );
        const decoys = lessonWords
          .filter((w) => w !== orderWord)
          .map((w) => w.english)
          .filter((word) => !sentenceTokens.has(word.toLowerCase()))
          .slice(0, 3);
        rows.push({
          ...unit,
          lesson,
          type: "ORDER",
          question: `Bilde den Satz mit „${orderWord.english}“ (${orderWord.meaningFa}).`,
          answer: orderWord.exampleEn,
          wrong: decoys,
          explanation_fa: explanation(orderWord),
        });
      }
    });
  }

  return rows;
};

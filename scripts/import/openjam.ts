/**
 * Vocabulary lessons from openjam (MIT): English words with CEFR level,
 * Persian meaning, IPA, US audio and topic. Levels are taken from the
 * CEFR-J Vocabulary Profile where the word is listed there.
 */
import { parse } from "csv-parse/sync";

import { loadLocalCefrProfiles } from "./cefr-profiles";
import { emojiFor } from "./emoji";
import { fetchCached } from "./fetch";
import { grammarItems, shortMeaning, type GrammarItem } from "./grammar";
import {
  chunk,
  emptyParts,
  escapeRegExp,
  levelIndex,
  option,
  PARTS,
  pickOthers,
  SENTENCES_PER_LESSON,
  type ExerciseRow,
  type MixedLesson,
} from "./rows";
import { translateSentences } from "./google-translate";
import {
  checkSentence,
  lessonVocabularies,
  practiceSentence,
  sentenceLength,
  type LessonWord,
  type Lexicon,
} from "./known-words";
import {
  chooseMeaning,
  loadExcludedWords,
  loadFrequency,
  loadMeaningOverrides,
} from "./meanings";
import { patternSentences } from "./sentence-patterns";
import type { SentencePair } from "./tatoeba";
import { loadWiktionary } from "./wiktionary";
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
  /** openjam word id */
  id: string;
  english: string;
  level: string;
  category: string;
  partOfSpeech: string;
  ipa: string | null;
  audioUrl: string | null;
  meaningFa: string;
  /** other meanings of the word, most common first */
  otherMeaningsFa: string[];
  /** where meaningFa comes from: openjam, wiktionary or override */
  meaningSource: string;
  definitionEn: string;
  exampleEn: string | null;
  exampleFa: string | null;
  /** machine translation of exampleEn (Google), if available */
  exampleTranslationFa: string | null;
  emoji: string | null;
  rank: number;
  forms: string[];
  source: string;
  originalId: string | null;
  validationStatus: "unverified";
  /** in the dictionary, but not taught (excluded-words.csv) */
  noLesson?: boolean;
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

/** Parts of speech per word from CEFR-J (filled by loadCefrj). */
const posByWord = new Map<string, string[]>();

export const loadCefrj = async (refresh: boolean) => {
  const rows = parse(
    await fetchCached(CEFRJ, "cefrj-vocabulary-profile-1.5.csv", refresh),
    {
      columns: true,
      skip_empty_lines: true,
    }
  ) as { headword: string; CEFR: string; pos?: string }[];

  const levels = new Map<string, string>();
  posByWord.clear();
  for (const row of rows)
    for (const head of row.headword.split("/")) {
      const key = head.trim().toLowerCase();
      const current = levels.get(key);
      // keep the lowest level if a word appears more than once
      if (!current || levelIndex(row.CEFR) < levelIndex(current))
        levels.set(key, row.CEFR);
      // parts of speech of the lowest level ("shy": adjective; "run":
      // noun and verb, then other sources decide)
      if (row.pos) {
        const level = levelIndex(row.CEFR);
        if (!current || level < levelIndex(current))
          posByWord.set(key, [row.pos]);
        else if (level === levelIndex(current))
          posByWord.set(key, [
            ...new Set([...(posByWord.get(key) ?? []), row.pos]),
          ]);
      }
    }
  return levels;
};

/** openjam's examples belong to a meaning, not to a word: the one for
    "lazy" is about "faineant kings". Only sentences with the word help. */
const hasWord = (sentence: string | null, forms: string[]) =>
  !!sentence &&
  forms.some((f) => new RegExp(`\\b${escapeRegExp(f)}\\b`, "i").test(sentence));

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
  const wiktionary = await loadWiktionary();
  const overrides = loadMeaningOverrides();
  const excluded = loadExcludedWords();
  const freq = loadFrequency();

  const faBySense = new Map(translations.map((t) => [t.sense_id, t]));
  const phonBy = new Map(phonetics.map((p) => [p.word_id, p]));
  const localProfiles = loadLocalCefrProfiles();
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
    // the most common meaning, not just openjam's first one (WordNet order)
    const withFa = w.senses.filter((x) => !!faBySense.get(x.id)?.meaning);
    const key = w.english.toLowerCase();
    const choice = chooseMeaning({
      senses: withFa.map((x) => ({
        pos: x.part_of_speech,
        fa: faBySense.get(x.id)!.meaning,
        order: x.sense_order,
      })),
      cefrPos: posByWord.get(key),
      wiktionary: wiktionary.get(key),
      override: overrides.get(key),
      freq,
    });
    const sense =
      withFa[choice?.senseIndex ?? -1] ??
      withFa.find((x) => x.part_of_speech === choice?.pos) ??
      [...withFa].sort((a, b) => a.sense_order - b.sense_order)[0];
    if (!sense || !choice) continue;
    // a correction without a matching sense: nothing else of openjam fits
    const own = choice.source === "override" ? overrides.get(key) : undefined;
    const fits = !own || choice.senseIndex >= 0;
    const fa = fits ? faBySense.get(sense.id) : undefined;

    const profile = localProfiles.get(w.english.toLowerCase());
    const cefrLevel = cefrj.get(w.english.toLowerCase());
    const level = profile?.level ?? cefrLevel ?? w.level;
    if (levelIndex(level) < 0 || levelIndex(level) > levelIndex(maxLevel))
      continue;

    // most specific topic first (TOPIC_ORDER ends with the general ones)
    const cats = catsBy.get(w.id) ?? new Set<string>();
    const category = TOPIC_ORDER.find((slug) => cats.has(slug)) ?? "abstract";

    const phon = phonBy.get(w.id);
    const wordForms = formsBy.get(w.id) ?? [];
    result.push({
      id: w.id,
      english: w.english,
      level,
      category,
      partOfSpeech: choice.pos || sense.part_of_speech,
      ipa: phon?.ipa ?? null,
      audioUrl: phon?.audio_url ?? null,
      meaningFa: choice.fa,
      otherMeaningsFa: choice.others,
      meaningSource: choice.source,
      definitionEn: fits ? sense.definition_en : "",
      exampleEn:
        own?.example ??
        (fits && hasWord(sense.example_en, [w.english, ...wordForms])
          ? sense.example_en
          : null),
      exampleFa: own?.example ? null : (fa?.example ?? null),
      exampleTranslationFa: null,
      emoji:
        sense.part_of_speech === "noun" && TOPICS[category]?.concrete
          ? emojiFor(w.english)
          : null,
      rank: w.frequency_rank ?? 999_999,
      forms: wordForms,
      source: profile?.source ?? (cefrLevel ? "cefrj" : "openjam"),
      originalId: profile?.originalId
        ? `${profile.source}:${profile.originalId}`
        : cefrLevel
          ? `cefrj:${w.english.toLowerCase()}`
          : `openjam:${w.id}`,
      validationStatus: "unverified",
      ...(excluded.has(key) ? { noLesson: true } : {}),
    });
  }

  // whole example sentences in Persian (optional, Google Cloud Translation)
  const translated = await translateSentences(
    result.map((w) => w.exampleEn).filter((e): e is string => !!e)
  );
  for (const w of result)
    w.exampleTranslationFa = w.exampleEn
      ? (translated.get(w.exampleEn) ?? null)
      : null;

  return result;
};

const explanation = (w: Word) => {
  const ipa = w.ipa ? ` /${w.ipa}/` : "";
  const pos = POS_FA[w.partOfSpeech] ? ` (${POS_FA[w.partOfSpeech]})` : "";
  const example = w.exampleEn ? ` مثال: ${w.exampleEn}` : "";
  const exampleFa = w.exampleTranslationFa
    ? ` (ترجمهٔ ماشینی: ${w.exampleTranslationFa})`
    : "";
  const others = w.otherMeaningsFa?.length
    ? ` معانی دیگر: ${w.otherMeaningsFa.join(" / ")}.`
    : "";
  return `«${w.english}»${ipa}${pos} یعنی: ${w.meaningFa}.${others}${example}${exampleFa}`;
};

/** Finds the word (or one of its forms) in a sentence and blanks it. */
const gapSentence = (w: Word, sentence: string | null) => {
  if (!sentence) return null;
  for (const form of [w.english, ...w.forms].sort(
    (a, b) => b.length - a.length
  )) {
    const re = new RegExp(`\\b${escapeRegExp(form)}\\b`, "i");
    const match = sentence.match(re);
    if (match)
      return { sentence: sentence.replace(re, "___"), answer: match[0] };
  }
  return null;
};

/* ---------- sentences ---------- */

const PERSIAN_WORD = /^[؀-ۿ‌]+$/;

/** Short Persian meaning usable as a tile, or null. */
const sentenceMeaning = (w: Word) => {
  const fa = shortMeaning(w.meaningFa);
  const parts = fa.split(/\s+/);
  // a verb meaning ("افتخار احساس کردن") does not fit "It is ___"
  const verbLike = /(کردن|شدن|داشتن|بودن|دادن|زدن|گرفتن)$/.test(fa);
  return parts.length <= 3 &&
    !verbLike &&
    parts.every((p) => PERSIAN_WORD.test(p))
    ? fa
    : null;
};

const tokensOf = (s: string) =>
  [...s.toLowerCase().matchAll(/[a-z]+(?:'[a-z]+)?/g)].map((m) => m[0]);

const sentenceWords = (s: string) =>
  s
    .split(/\s+/)
    .map((t) => t.replace(/^[«"“(]+|[.,!?؟،؛:»"”)]+$/g, ""))
    .filter(Boolean);

/* ---------- meanings and word classes ---------- */

/** Persian meanings as a set: "انسان، بشر" → {انسان, بشر}. */
const meaningSet = (w: Word) =>
  new Set(
    w.meaningFa
      .replace(/\([^)]*\)/g, "")
      .split(/[،,;؛/]/)
      .map((m) => m.trim())
      .filter(Boolean)
  );

/** Two words share a Persian meaning (person / human = انسان). */
const sameMeaning = (a: Word, b: Word) => {
  const set = meaningSet(a);
  return [...meaningSet(b)].some((m) => set.has(m));
};

/** One word per Persian meaning, so no two answer choices look the same. */
const distinctMeanings = (list: Word[]) => {
  const seen = new Set<string>();
  return list.filter((w) => {
    if (seen.has(w.meaningFa)) return false;
    seen.add(w.meaningFa);
    return true;
  });
};

// word class of the gap → classes for wrong answers that cannot fit
const GAP_DECOY_CLASS: Record<string, string[]> = {
  noun: ["adjective", "adverb"],
  verb: ["adjective", "adverb"],
  adjective: ["verb"],
  adverb: ["noun"],
};

/* ---------- lessons ---------- */

/**
 * Words that everyday sentences need all the time. Their own topics come
 * late in A1 ("need" in one of the last lessons), so they are taught first,
 * in lessons of their own; the later lessons stay as they are.
 */
const BASIC_WORDS = `
  need want like go come home
  eat drink buy water food house
  see take make time day evening
  live work learn read speak help
  good new big small important morning
  open sleep play know talk night
  hot cold happy beautiful friend school
`
  .trim()
  .split(/\s+/);

export type LessonPlan = {
  level: string;
  category: string;
  /** lesson of BASIC_WORDS */
  basics: boolean;
  /** all words of the topic, and the ones of this lesson */
  list: Word[];
  words: Word[];
  /** position in the topic, from 0 */
  index: number;
  lesson: string;
};

type PlanOptions = { wordsPerLesson: number; maxWordsPerTopic: number };

/** Which lesson teaches which words, in course order. */
export const planLessons = (
  words: Word[],
  { wordsPerLesson, maxWordsPerTopic }: PlanOptions
): LessonPlan[] => {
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
  const lessonsOf = (
    level: string,
    category: string,
    list: Word[],
    basics: boolean
  ) =>
    // A1 is already in use: leave gaps instead of moving every later word
    // into another lesson. The other levels are divided without them.
    (level === "A1"
      ? chunk(list, wordsPerLesson).map((c) => c.filter((w) => !w.noLesson))
      : chunk(
          list.filter((w) => !w.noLesson),
          wordsPerLesson
        )
    )
      .filter((lessonWords) => lessonWords.length > 0)
      .map((lessonWords, index) => ({
      level,
      category,
      basics,
      list: list.filter((w) => !w.noLesson),
      words: lessonWords,
      index,
      lesson: `${index + 1}. ${lessonWords.map((w) => w.english).join(", ")}`,
    }));

  const byEnglish = new Map(words.map((w) => [w.english, w]));
  const basics = BASIC_WORDS.map((w) => byEnglish.get(w)).filter(
    (w): w is Word => w?.level === "A1"
  );
  return [
    ...(basics.length >= wordsPerLesson
      ? lessonsOf("A1", "basics", basics, true)
      : []),
    ...keys.flatMap((key) => {
      const [level, category] = key.split("::");
      const list = groups
        .get(key)!
        .sort((a, b) => a.rank - b.rank)
        .slice(0, maxWordsPerTopic);
      return list.length < 2 ? [] : lessonsOf(level, category, list, false);
    }),
  ];
};

/** What each lesson allows; the own lessons come first in their level. */
export const planVocabularies = (
  plans: LessonPlan[],
  ownLessons: { level: string; words: LessonWord[] }[]
) => {
  const course = [...ownLessons, ...plans].sort(
    (a, b) => levelIndex(a.level) - levelIndex(b.level)
  );
  const vocabularies = lessonVocabularies(course);
  return new Map(course.map((lesson, i) => [lesson, vocabularies[i]]));
};

const TITLES = {
  basics: { de: "Wichtige Wörter", fa: "مهم‌ترین واژه‌ها" },
  ...TOPICS,
} as Record<string, { de: string; fa: string }>;

const grammarRow = (item: GrammarItem) => ({
  source: "lingo-grammar",
  original_id: `${item.kind}:${item.word}`,
  type: item.type,
  question: item.question,
  answer: item.answer,
  wrong: item.wrong,
  explanation_fa: item.explanation_fa,
});

/** Sentence sources in order of preference. */
type Candidate = SentencePair & { word: Word };

const sourceOf = (p: SentencePair) => p.origin ?? "lingo-pattern";

/**
 * Vocabulary lessons where every lesson mixes all parts:
 * new words, grammar, gap text, translation and spelling.
 *
 * Every sentence uses only words the learner knows by then and practises a
 * new word of the lesson (known-words.ts). If there is no such sentence,
 * the lesson has fewer exercises.
 */
export const buildVocabularyLessons = (
  allWords: Word[],
  {
    course,
    lexicon,
    ownLessons = [],
    sentences = [],
    aiSentences = [],
    ...planOptions
  }: PlanOptions & {
    course: string;
    lexicon: Lexicon;
    /** lessons of content/lessons.csv, they come first in their level */
    ownLessons?: { level: string; words: LessonWord[] }[];
    /** English–Persian sentence pairs (Tatoeba), optional */
    sentences?: SentencePair[];
    /** sentences of content/data/ai-sentences.json, optional */
    aiSentences?: SentencePair[];
  }
) => {
  const lessons: MixedLesson[] = [];
  const plans = planLessons(allWords, planOptions);
  const vocabularies = planVocabularies(plans, ownLessons);
  // words that are not taught are no wrong answers and no synonyms either
  const words = allWords.filter((w) => !w.noLesson);

  // all classes of a spelling ("clean": verb and adjective)
  const classes = new Map<string, Set<string>>();
  for (const w of words) {
    if (!classes.has(w.english)) classes.set(w.english, new Set());
    classes.get(w.english)!.add(w.partOfSpeech);
  }
  const classesOf = (english: string) => classes.get(english) ?? new Set();

  // English words by Persian meaning: other correct answers when writing
  const byMeaning = new Map<string, Set<string>>();
  for (const w of words)
    if (/^[a-z]+$/.test(w.english))
      for (const m of meaningSet(w)) {
        if (!byMeaning.has(m)) byMeaning.set(m, new Set());
        byMeaning.get(m)!.add(w.english);
      }
  const synonymsOf = (w: Word) =>
    [...meaningSet(w)]
      .flatMap((m) => [...(byMeaning.get(m) ?? [])])
      .filter((e, i, all) => e !== w.english && all.indexOf(e) === i)
      .slice(0, 6);

  const byLevel = new Map<string, Word[]>();
  for (const w of words) {
    if (!byLevel.has(w.level)) byLevel.set(w.level, []);
    byLevel.get(w.level)!.push(w);
  }
  const bySpelling = new Map<string, Word>();
  for (const w of words)
    for (const form of [...w.forms, w.english]) bySpelling.set(form, w);

  // sentence pairs by word, shortest first; each sentence is used once
  const byToken = (pairs: SentencePair[]) => {
    const map = new Map<string, SentencePair[]>();
    for (const pair of [...pairs].sort((a, b) => a.en.length - b.en.length))
      for (const t of new Set(tokensOf(pair.en))) {
        if (!map.has(t)) map.set(t, []);
        map.get(t)!.push(pair);
      }
    return map;
  };
  const tatoeba = byToken(sentences);
  const ai = byToken(aiSentences);
  const usedSentences = new Set<string>();

  // Verb and adjective forms per level, verbs and adjectives taking turns
  const usedGrammar = new Set<string>();
  const grammarPointer = new Map<string, number>();
  const grammarPool = new Map<string, GrammarItem[]>();
  for (const [lvl, list] of byLevel) {
    const sorted = [...list].sort((a, b) => a.rank - b.rank);
    const verbs = sorted
      .filter((w) => w.partOfSpeech === "verb")
      .flatMap(grammarItems);
    const adjectives = sorted
      .filter((w) => w.partOfSpeech === "adjective")
      .flatMap(grammarItems);
    const mixed: GrammarItem[] = [];
    for (let i = 0; i < Math.max(verbs.length, adjectives.length); i++) {
      if (verbs[i]) mixed.push(verbs[i]);
      if (adjectives[i]) mixed.push(adjectives[i]);
    }
    grammarPool.set(lvl, mixed);
  }
  const usedGaps = new Set<string>();
  const usedSpelling = new Set<string>();

  for (const plan of plans) {
    const { level, category, basics, list, words: lessonWords } = plan;
    const { index: li, lesson } = plan;
    const vocabulary = vocabularies.get(plan)!;
    const topic = TITLES[category];
    const unit = {
      course,
      level,
      unit: `Wortschatz: ${topic.de}`,
      unit_description: `${topic.fa} · ${list.length} Wörter`,
      unit_icon: undefined,
    };
    const fits = (sentence: string) =>
      checkSentence(sentence, level, vocabulary, lexicon).ok;

    // a lesson needs at least 2 words for answer choices; merge a short tail
    const pool =
      lessonWords.length >= 3
        ? lessonWords
        : list.slice(-Math.max(3, lessonWords.length));
    const parts = emptyParts();
    const row = (r: Omit<ExerciseRow, keyof typeof unit | "lesson">) =>
      ({ source: "openjam", ...unit, lesson, ...r }) as ExerciseRow;
    const opt = (w: Word) => option(w.english, null, w.audioUrl);

    // The nearest words of the topic and level, for wrong answers.
    const start = li * planOptions.wordsPerLesson;
    const neighbours = [
      ...list
        .map((w, i) => ({ w, d: Math.abs(i - start) }))
        .filter(({ w }) => !lessonWords.includes(w))
        .sort((a, b) => a.d - b.d)
        .map(({ w }) => w),
      ...(byLevel.get(level) ?? []).filter((w) => !list.includes(w)),
    ];

    /* 1) Vocabulary: meaning ↔ word, listening, matching */
    const half = Math.ceil(lessonWords.length / 2);
    lessonWords.forEach((w, i) => {
      // The basic words come again in their topic. They get both kinds here;
      // the one that is asked again later is removed at the end.
      if (i < half || basics) {
        const others = pickOthers(
          pool.filter((o) => !sameMeaning(o, w)),
          w,
          3,
          i
        );
        if (others.length > 0)
          parts.vocabulary.push(
            row({
              original_id: `openjam:${w.id}`,
              type: "SELECT",
              question: `Welches Wort bedeutet „${w.meaningFa}“?`,
              answer: opt(w),
              wrong: others.map(opt),
              explanation_fa: explanation(w),
            })
          );
      }
      if (i >= half || basics) {
        const others = pickOthers(
          distinctMeanings(pool.filter((o) => !sameMeaning(o, w))),
          w,
          3,
          i + 1
        );
        if (others.length > 0)
          parts.vocabulary.push(
            row({
              original_id: `openjam:${w.id}`,
              type: "ASSIST",
              question: w.english,
              answer: w.meaningFa,
              wrong: others.map((o) => o.meaningFa),
              explanation_fa: explanation(w),
            })
          );
      }
    });

    const listenWord = lessonWords.find((w) => !!w.audioUrl) ?? lessonWords[0];
    const listenOthers = pickOthers(
      pool.filter((o) => !sameMeaning(o, listenWord)),
      listenWord,
      3,
      5
    );
    if (listenOthers.length > 0)
      parts.vocabulary.push(
        row({
          original_id: `openjam:${listenWord.id}`,
          type: "LISTEN",
          question: listenWord.meaningFa,
          answer: opt(listenWord),
          wrong: listenOthers.map(opt),
          explanation_fa: explanation(listenWord),
        })
      );

    const matchWords = lessonWords
      .filter((w) => !/[;=|]/.test(w.english + w.meaningFa))
      .slice(0, 5);
    if (matchWords.length >= 4)
      parts.vocabulary.push(
        row({
          original_id: matchWords.map((w) => `openjam:${w.id}`).join(" "),
          type: "MATCH",
          question:
            "Ordne die englischen Wörter ihren persischen Bedeutungen zu.",
          answer: matchWords
            .map((w) => `${w.english}=${w.meaningFa}`)
            .join(";"),
          wrong: [],
        })
      );

    /* 2) Grammar: forms of a word of the lesson (plural, a/an, …) and of
       a verb or adjective of the level (past, comparative, …), so the
       lessons go through all grammar topics. A form asked in a sentence
       ("This one is ___ than that one.") must fit the lesson, too. */
    if (!basics) {
      const itemFits = (item: GrammarItem) => {
        const sentence = practiceSentence(item);
        return !sentence || fits(sentence);
      };
      const own = lessonWords
        .flatMap(grammarItems)
        .filter((it) => !usedGrammar.has(it.question));
      const first = [
        ...own.slice(li % Math.max(own.length, 1)),
        ...own.slice(0, li % Math.max(own.length, 1)),
      ].find(itemFits);
      const levelPool = grammarPool.get(level) ?? [];
      const pointer = grammarPointer.get(level) ?? 0;
      const fromLevel: GrammarItem[] = [];
      for (
        let k = 0;
        k < levelPool.length && fromLevel.length < (first ? 1 : 2);
        k++
      ) {
        const it = levelPool[(pointer + k) % levelPool.length];
        if (it.kind === first?.kind || usedGrammar.has(it.question)) continue;
        if (fromLevel.some((f) => f.question === it.question)) continue;
        if (!itemFits(it)) continue;
        fromLevel.push(it);
        grammarPointer.set(level, pointer + k + 1);
      }
      for (const item of [...(first ? [first] : []), ...fromLevel]) {
        usedGrammar.add(item.question);
        parts.grammar.push(row(grammarRow(item)));
      }
      if (parts.grammar.length === 0) {
        // nothing new left: repeat a form from the lesson's words
        const again = lessonWords.flatMap(grammarItems).find(itemFits);
        if (again) parts.grammar.push(row(grammarRow(again)));
      }
    }

    /* 3) Sentences with the new words, from real people (Tatoeba), from the
       AI cache or from patterns, in this order. First one sentence for each
       word, then the second ones, so the lesson practises many words. */
    const perWord = lessonWords.map((word): Candidate[] => {
      const forms = [word.english.toLowerCase(), ...word.forms];
      const find = (pairs: Map<string, SentencePair[]>) =>
        forms.flatMap((form) => pairs.get(form) ?? []);
      return [
        ...find(tatoeba),
        ...find(ai),
        ...patternSentences(word).map((p) => ({ ...p, level })),
      ]
        .filter(
          (p) =>
            sentenceLength(p.en) >= 3 &&
            // one Persian word ("دیوانه‌ای؟") is no sentence to put together
            p.fa.trim().split(/\s+/).length >= 2 &&
            fits(p.en)
        )
        .map((p) => ({ ...p, word }));
    });
    const queue: Candidate[] = [];
    for (let k = 0; k < Math.max(...perWord.map((c) => c.length)); k++)
      for (const candidates of perWord)
        if (candidates[k]) queue.push(candidates[k]);
    const nextSentence = () => {
      while (queue.length > 0) {
        const p = queue.shift()!;
        const key = p.en.toLowerCase();
        if (usedSentences.has(key)) continue;
        usedSentences.add(key);
        return p;
      }
      return undefined;
    };
    const about = (p: Candidate) =>
      `«${p.en}» = «${p.fa}»${p.source ? ` (${p.source})` : ""}`;
    const rowSource = (p: Candidate) => ({
      source: sourceOf(p),
      original_id: p.id ?? `${sourceOf(p)}:${p.en}`,
    });

    const picked = Array.from({ length: SENTENCES_PER_LESSON }, () =>
      nextSentence()
    ).filter((p): p is Candidate => !!p);
    // in turn: English → Persian, build the sentence, Persian → English
    const toBuild = picked.filter((_, i) => i % 3 === 1);
    const toTranslate = picked.filter((_, i) => i % 3 !== 1);
    for (const orderPair of toBuild)
      // No extra word tiles: other lesson words ("smith", "doctor") let the
      // learner build a different, also correct sentence.
      parts.grammar.push(
        row({
          ...rowSource(orderPair),
          type: "ORDER",
          question: orderPair.fa,
          answer: orderPair.en,
          wrong: [],
          explanation_fa: `ترتیب کلمات در جملهٔ انگلیسی: فاعل + فعل + مفعول. ${about(orderPair)}`,
        })
      );

    toTranslate.forEach((p, i) => {
      const toPersian = i % 2 === 0;
      const answer = toPersian ? p.fa : p.en;
      const answerWords = new Set(
        sentenceWords(answer).map((t) => t.toLowerCase())
      );
      // Extra tiles: only known words, and none that means the same as a
      // word of the sentence (that would be another correct translation).
      const inSentence = tokensOf(p.en)
        .map((t) => bySpelling.get(t))
        .filter((w): w is Word => !!w);
      const allMeanings = (w: Word) => [
        ...meaningSet(w),
        ...(w.otherMeaningsFa ?? []),
      ];
      const taken = new Set(inSentence.flatMap(allMeanings));
      const decoys = [...lessonWords, ...neighbours.slice(0, 60)]
        .filter(
          (w) =>
            vocabulary.known.has(w.english) &&
            /^[a-z]+$/.test(w.english) &&
            !inSentence.includes(w) &&
            !allMeanings(w).some((m) => taken.has(m) || p.fa.includes(m))
        )
        .map((w) => (toPersian ? sentenceMeaning(w) : w.english))
        .filter(
          (t): t is string => !!t && !/\s/.test(t) && !answerWords.has(t)
        );
      parts.translation.push(
        row({
          ...rowSource(p),
          type: "TRANSLATE",
          question: toPersian ? p.en : p.fa,
          answer,
          wrong: [...new Set(decoys)].slice(0, 3),
          explanation_fa: about(p),
        })
      );
    });

    /* 4) Gap text: the word missing in its example sentence, or in another
       sentence with the word */
    const addGap = (
      w: Word,
      gap: { sentence: string; answer: string },
      more: Partial<ExerciseRow>
    ) => {
      usedGaps.add(gap.sentence);
      // Wrong answers of another word class, so only one answer makes
      // sense ("six ___ on the bus": men, not happy / again / quickly).
      const decoyClasses = GAP_DECOY_CLASS[w.partOfSpeech] ?? [];
      const decoyPool = [...lessonWords, ...neighbours].filter(
        (o) =>
          decoyClasses.includes(o.partOfSpeech) &&
          /^[a-z]+$/.test(o.english) &&
          !classesOf(o.english).has(w.partOfSpeech) &&
          !sameMeaning(o, w)
      );
      const others = pickOthers(
        [...new Set(decoyPool)].slice(0, 12),
        w,
        3,
        parts.gap.length + li
      )
        .map((o) => o.english)
        .filter((text) => text.toLowerCase() !== gap.answer.toLowerCase());
      if (others.length === 0) return;
      parts.gap.push(
        row({
          original_id: `openjam:${w.id}`,
          type: "SELECT",
          question: `Fülle die Lücke: ${gap.sentence}`,
          answer: gap.answer,
          wrong: others,
          explanation_fa: explanation(w),
          ...more,
        })
      );
    };
    for (const w of lessonWords) {
      if (parts.gap.length >= 2) break;
      const gap = gapSentence(w, w.exampleEn);
      if (!gap || usedGaps.has(gap.sentence) || !fits(w.exampleEn!)) continue;
      // a sentence with a full stop, not a note such as "old people"
      if (!/^[A-Z].*[.!?]$/.test(w.exampleEn!)) continue;
      addGap(w, gap, {});
    }
    while (parts.gap.length < 2) {
      const p = nextSentence();
      if (!p) break;
      const gap = gapSentence(p.word, p.en);
      if (!gap || usedGaps.has(gap.sentence)) continue;
      addGap(p.word, gap, {
        ...rowSource(p),
        explanation_fa: `${about(p)} ${explanation(p.word)}`,
      });
    }

    /* 5) Spelling: write the word (from the meaning, from listening) */
    const spellable = lessonWords.filter(
      (w) => !/[|;=]/.test(w.english) && !!w.meaningFa
    );
    const addType = (w: Word) => {
      // every English word with this Persian meaning is correct
      const synonyms = synonymsOf(w);
      parts.spelling.push(
        row({
          original_id: `openjam:${w.id}`,
          type: "TYPE",
          question: `Schreibe auf Englisch: „${w.meaningFa}“`,
          answer: [w.english, ...synonyms].join("|"),
          wrong: [],
          explanation_fa: `املا: ${w.english}.${synonyms.length ? ` این‌ها هم درست‌اند: ${synonyms.join("، ")}.` : ""} ${explanation(w)}`,
        })
      );
    };
    const addListenType = (w: Word) =>
      parts.spelling.push(
        row({
          original_id: `openjam:${w.id}`,
          type: "LISTEN_TYPE",
          question: `Schreibe auf Englisch: „${w.meaningFa}“`,
          answer: w.english,
          wrong: [],
          explanation_fa: `املا: ${w.english}. ${explanation(w)}`,
        })
      );
    if (basics) {
      // more than needed, see 1)
      spellable.slice(0, 2).forEach(addType);
      spellable
        .filter((w) => !!w.audioUrl)
        .slice(2, 4)
        .forEach(addListenType);
    } else {
      // a question that was asked in an earlier lesson is not repeated
      const typeWord = [...spellable]
        .reverse()
        .find((w) => !usedSpelling.has(w.meaningFa));
      if (typeWord) usedSpelling.add(typeWord.meaningFa);
      const listenTypeWord = spellable.find(
        (w) => w !== typeWord && !!w.audioUrl && !usedSpelling.has(w.meaningFa)
      );
      if (listenTypeWord) usedSpelling.add(listenTypeWord.meaningFa);
      if (typeWord) addType(typeWord);
      if (listenTypeWord) addListenType(listenTypeWord);
    }

    lessons.push({ unit, level, lesson, parts, basics, vocabulary });
  }

  // The seed finds the progress by level, type and question, so a question
  // of the basic lessons must not come again later.
  const later = new Set(
    lessons
      .filter((l) => !l.basics && l.level === "A1")
      .flatMap((l) => Object.values(l.parts).flat())
      .map((r) => `${r.type}::${r.question}`)
  );
  for (const l of lessons)
    if (l.basics)
      for (const part of PARTS)
        l.parts[part] = l.parts[part].filter(
          (r) => !later.has(`${r.type}::${r.question}`)
        );

  return lessons;
};

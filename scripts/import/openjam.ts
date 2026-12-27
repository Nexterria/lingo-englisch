/**
 * Vocabulary lessons from openjam (MIT): English words with CEFR level,
 * Persian meaning, IPA, US audio and topic. Levels are taken from the
 * CEFR-J Vocabulary Profile where the word is listed there.
 */
import { parse } from "csv-parse/sync";

import { loadLocalCefrProfiles } from "./cefr-profiles";
import { emojiFor } from "./emoji";
import { fetchCached } from "./fetch";
import {
  comparison,
  grammarItems,
  indefiniteArticle,
  isCountable,
  isPluralWord,
  shortMeaning,
  type GrammarItem,
} from "./grammar";
import {
  chunk,
  emptyParts,
  escapeRegExp,
  levelIndex,
  option,
  pickOthers,
  type ExerciseRow,
  type MixedLesson,
} from "./rows";
import { translateSentences } from "./google-translate";
import { chooseMeaning, loadFrequency, loadMeaningOverrides } from "./meanings";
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
    const fa = faBySense.get(sense.id);

    const profile = localProfiles.get(w.english.toLowerCase());
    const cefrLevel = cefrj.get(w.english.toLowerCase());
    const level = profile?.level ?? cefrLevel ?? w.level;
    if (levelIndex(level) < 0 || levelIndex(level) > levelIndex(maxLevel))
      continue;

    // most specific topic first (TOPIC_ORDER ends with the general ones)
    const cats = catsBy.get(w.id) ?? new Set<string>();
    const category = TOPIC_ORDER.find((slug) => cats.has(slug)) ?? "abstract";

    const phon = phonBy.get(w.id);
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
      definitionEn: sense.definition_en,
      exampleEn: sense.example_en,
      exampleFa: fa?.example ?? null,
      exampleTranslationFa: null,
      emoji:
        sense.part_of_speech === "noun" && TOPICS[category]?.concrete
          ? emojiFor(w.english)
          : null,
      rank: w.frequency_rank ?? 999_999,
      forms: formsBy.get(w.id) ?? [],
      source: profile?.source ?? (cefrLevel ? "cefrj" : "openjam"),
      originalId: profile?.originalId
        ? `${profile.source}:${profile.originalId}`
        : cefrLevel
          ? `cefrj:${w.english.toLowerCase()}`
          : `openjam:${w.id}`,
      validationStatus: "unverified",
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

/* ---------- sentences to translate ---------- */

const PERSIAN_WORD = /^[؀-ۿ‌]+$/;

/** Short Persian meaning usable inside a sentence, or null. */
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

/** Stable "random" number for a text: the same input gives the same pick
    on every import, so progress stays matched to its exercises. */
const hashOf = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const pickBy = <T>(items: T[], seed: string): T | undefined =>
  items.length ? items[hashOf(seed) % items.length] : undefined;

type Template = (en: string, a: string, fa: string) => [string, string];

// Things you can see and hold (words with a picture): everyday sentences.
const THING_TEMPLATES: Template[] = [
  (en) => [`Where is the ${en}?`, "{fa} کجاست؟"],
  (en, a) => [`I have ${a} ${en}.`, "یک {fa} دارم."],
  (en, a) => [`I need ${a} ${en}.`, "به یک {fa} نیاز دارم."],
  (en, a) => [`I see ${a} ${en}.`, "یک {fa} می‌بینم."],
  (en) => [`The ${en} is here.`, "{fa} اینجاست."],
  (en, a) => [`This is ${a} ${en}.`, "این یک {fa} است."],
  (en) => [`I like the ${en}.`, "{fa} را دوست دارم."],
  (en) => [`The ${en} is new.`, "{fa} جدید است."],
];
// Other nouns ("the access", "the ability"): sentences that fit any noun.
const NOUN_TEMPLATES: Template[] = [
  (en) => [`The ${en} is important.`, "{fa} مهم است."],
  (en) => [`We talk about the ${en}.`, "درباره‌ی {fa} حرف می‌زنیم."],
];
const ADJECTIVE_TEMPLATES: Template[] = [
  (en) => [`It is very ${en}.`, "خیلی {fa} است."],
  (en) => [`It is not ${en}.`, "{fa} نیست."],
  (en) => [`Is it ${en}?`, "آیا {fa} است؟"],
];

/**
 * A short, easy sentence with the word and its exact Persian translation,
 * built from a pattern (no machine translation). The pattern is picked at
 * random per word, so the sentences vary.
 */
const templateSentence = (w: Word): SentencePair | null => {
  if (!/^[a-z]+$/.test(w.english)) return null;
  if (isPluralWord(w.english)) return null; // "children" is not "a child"
  const fa = sentenceMeaning(w);
  if (!fa) return null;
  const templates =
    w.partOfSpeech === "noun" && isCountable(w)
      ? TOPICS[w.category]?.concrete
        ? THING_TEMPLATES
        : NOUN_TEMPLATES
      : w.partOfSpeech === "adjective" && comparison(w)
        ? ADJECTIVE_TEMPLATES
        : null;
  const template = templates && pickBy(templates, w.english);
  if (!template) return null;
  const [en, faPattern] = template(w.english, indefiniteArticle(w.english), fa);
  return { en, fa: faPattern.replace("{fa}", fa), level: w.level };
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

const grammarRow = (item: GrammarItem) => ({
  source: "lingo-grammar",
  original_id: `${item.kind}:${item.word}`,
  type: item.type,
  question: item.question,
  answer: item.answer,
  wrong: item.wrong,
  explanation_fa: item.explanation_fa,
});

/**
 * Vocabulary lessons where every lesson mixes all parts:
 * new words, grammar, gap text, translation and spelling.
 */
export const buildVocabularyLessons = (
  words: Word[],
  {
    course,
    wordsPerLesson,
    maxWordsPerTopic,
    sentences = [],
  }: {
    course: string;
    wordsPerLesson: number;
    maxWordsPerTopic: number;
    /** English–Persian sentence pairs (Tatoeba), optional */
    sentences?: SentencePair[];
  }
) => {
  const lessons: MixedLesson[] = [];

  const groups = new Map<string, Word[]>();
  for (const w of words) {
    const key = `${w.level}::${w.category}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(w);
  }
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

  // sentence pairs by word, shortest first; each pair is used once
  const pairsByToken = new Map<string, SentencePair[]>();
  for (const pair of [...sentences].sort((a, b) => a.en.length - b.en.length))
    for (const t of new Set(tokensOf(pair.en))) {
      if (!pairsByToken.has(t)) pairsByToken.set(t, []);
      pairsByToken.get(t)!.push(pair);
    }
  const usedPairs = new Set<SentencePair>();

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
  const usedTemplates = new Set<string>();
  const usedSentences = new Set<string>();
  const usedGaps = new Set<string>();
  const usedSpelling = new Set<string>();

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
      unit_icon: undefined,
    };

    chunk(list, wordsPerLesson).forEach((lessonWords, li) => {
      // a lesson needs at least 2 words for answer choices; merge a short tail
      const pool =
        lessonWords.length >= 3
          ? lessonWords
          : list.slice(-Math.max(3, lessonWords.length));
      const lesson = `${li + 1}. ${lessonWords.map((w) => w.english).join(", ")}`;
      const parts = emptyParts();
      const row = (r: Omit<ExerciseRow, keyof typeof unit | "lesson">) =>
        ({ source: "openjam", ...unit, lesson, ...r }) as ExerciseRow;
      const opt = (w: Word) => option(w.english, null, w.audioUrl);

      // Words of the lesson first, then the nearest words of the topic and
      // level, for parts the lesson's own words can't fill.
      const start = li * wordsPerLesson;
      const neighbours = [
        ...list
          .map((w, i) => ({ w, d: Math.abs(i - start) }))
          .filter(({ w }) => !lessonWords.includes(w))
          .sort((a, b) => a.d - b.d)
          .map(({ w }) => w),
        ...(byLevel.get(level) ?? []).filter((w) => !list.includes(w)),
      ];
      const candidates = [...lessonWords, ...neighbours];

      /* 1) Vocabulary: meaning ↔ word, listening, matching */
      const half = Math.ceil(lessonWords.length / 2);
      lessonWords.forEach((w, i) => {
        if (i < half) {
          const others = pickOthers(
            pool.filter((o) => !sameMeaning(o, w)),
            w,
            3,
            i
          );
          if (others.length === 0) return;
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
        } else {
          const others = pickOthers(
            distinctMeanings(pool.filter((o) => !sameMeaning(o, w))),
            w,
            3,
            i + 1
          );
          if (others.length === 0) return;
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

      const listenWord =
        lessonWords.find((w) => !!w.audioUrl) ?? lessonWords[0];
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
         lessons go through all grammar topics. */
      const own = lessonWords
        .flatMap(grammarItems)
        .filter((it) => !usedGrammar.has(it.question));
      const first = own.length ? own[li % own.length] : undefined;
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
        fromLevel.push(it);
        grammarPointer.set(level, pointer + k + 1);
      }
      for (const item of [...(first ? [first] : []), ...fromLevel]) {
        usedGrammar.add(item.question);
        parts.grammar.push(row(grammarRow(item)));
      }
      if (parts.grammar.length === 0) {
        // nothing new left: repeat a form from the lesson's words
        const again = lessonWords.flatMap(grammarItems)[0];
        if (again) parts.grammar.push(row(grammarRow(again)));
      }

      // each sentence only once in the whole course
      const orderWord = candidates.find((w) => {
        const count = w.exampleEn?.trim().split(/\s+/).length ?? 0;
        return count >= 3 && count <= 8 && !usedSentences.has(w.exampleEn!);
      });
      if (orderWord?.exampleEn) usedSentences.add(orderWord.exampleEn);
      // openjam's Persian examples are not translations of the English
      // ones, so the word and its meaning are the hint instead.
      if (orderWord?.exampleEn) {
        // No extra word tiles: other lesson words ("smith", "doctor")
        // let the learner build a different, also correct sentence
        // ("smith is a worker"), which would then count as wrong.
        parts.grammar.push(
          row({
            original_id: `openjam:${orderWord.id}`,
            type: "ORDER",
            question: `Satzbau: Bilde den Satz mit „${orderWord.english}“ (${orderWord.meaningFa}).`,
            answer: orderWord.exampleEn,
            wrong: [],
            explanation_fa: `ترتیب کلمات در جملهٔ انگلیسی: فاعل + فعل + مفعول. ${explanation(orderWord)}`,
          })
        );
      }

      /* 3) Gap text: the word missing in its example sentence */
      for (const w of candidates) {
        if (parts.gap.length >= 2) break;
        const gap = gapSentence(w);
        if (!gap || usedGaps.has(gap.sentence)) continue;
        usedGaps.add(gap.sentence);
        // Wrong answers of another word class, so only one answer makes
        // sense ("six ___ on the bus": men, not happy / again / quickly).
        const fits = GAP_DECOY_CLASS[w.partOfSpeech] ?? [];
        const decoyPool = [...lessonWords, ...list, ...neighbours].filter(
          (o) =>
            fits.includes(o.partOfSpeech) &&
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
        if (others.length === 0) continue;
        parts.gap.push(
          row({
            original_id: `openjam:${w.id}`,
            type: "SELECT",
            question: `Fülle die Lücke: ${gap.sentence}`,
            answer: gap.answer,
            wrong: others,
            explanation_fa: explanation(w),
          })
        );
      }

      /* 4) Translation: whole sentences, both directions */
      const picked: SentencePair[] = [];
      for (const w of candidates) {
        if (picked.length >= 2) break;
        const forms = [w.english.toLowerCase(), ...w.forms];
        const fitting = forms
          .flatMap((f) => pairsByToken.get(f) ?? [])
          .filter(
            (p) => !usedPairs.has(p) && levelIndex(p.level) <= levelIndex(level)
          );
        // short sentences first (easy to write), then a random one of them
        const shortest = Math.min(
          ...fitting.map((p) => p.en.split(/\s+/).length)
        );
        const pair = pickBy(
          fitting.filter((p) => p.en.split(/\s+/).length <= shortest + 2),
          w.english
        );
        if (pair) {
          usedPairs.add(pair);
          picked.push(pair);
        }
      }
      for (const w of candidates) {
        if (picked.length >= 2) break;
        const pair = templateSentence(w);
        if (!pair || picked.some((p) => p.en === pair.en)) continue;
        // prefer sentences not used in an earlier lesson
        if (usedTemplates.has(pair.en)) continue;
        usedTemplates.add(pair.en);
        picked.push(pair);
      }
      // every lesson needs a translation: repeat a sentence if nothing new
      // is left (the check marks it as a duplicate)
      if (picked.length === 0) {
        const again = candidates.map(templateSentence).find((p) => !!p);
        if (again) picked.push(again);
      }
      const faDecoys = lessonWords
        .map(sentenceMeaning)
        .filter((m): m is string => !!m);
      const enDecoys = lessonWords.map((w) => w.english);
      picked.forEach((p, i) => {
        const toPersian = i % 2 === 0;
        const answer = toPersian ? p.fa : p.en;
        const answerWords = new Set(
          sentenceWords(answer).map((t) => t.toLowerCase())
        );
        const decoys = [
          ...picked
            .filter((o) => o !== p)
            .flatMap((o) => sentenceWords(toPersian ? o.fa : o.en)),
          ...(toPersian ? faDecoys.flatMap((m) => m.split(/\s+/)) : enDecoys),
        ].filter((t) => !answerWords.has(t.toLowerCase()));
        parts.translation.push(
          row({
            source: p.source ? "tatoeba" : "lingo-pattern",
            original_id: p.id ?? `pattern:${p.en}`,
            type: "TRANSLATE",
            question: toPersian ? p.en : p.fa,
            answer,
            wrong: [...new Set(decoys)].slice(0, 3),
            explanation_fa: `«${p.en}» = «${p.fa}»${p.source ? ` (${p.source})` : ""}`,
          })
        );
      });

      /* 5) Spelling: write the word (from the meaning, from listening) */
      const spellable = lessonWords.filter(
        (w) => !/[|;=]/.test(w.english) && !!w.meaningFa
      );
      // a question that was asked in an earlier lesson is not repeated
      const typeWord = [...spellable]
        .reverse()
        .find((w) => !usedSpelling.has(w.meaningFa));
      if (typeWord) usedSpelling.add(typeWord.meaningFa);
      const listenTypeWord = spellable.find(
        (w) => w !== typeWord && !!w.audioUrl && !usedSpelling.has(w.meaningFa)
      );
      if (listenTypeWord) usedSpelling.add(listenTypeWord.meaningFa);
      if (typeWord) {
        // every English word with this Persian meaning is correct
        const synonyms = synonymsOf(typeWord);
        parts.spelling.push(
          row({
            original_id: `openjam:${typeWord.id}`,
            type: "TYPE",
            question: `Schreibe auf Englisch: „${typeWord.meaningFa}“`,
            answer: [typeWord.english, ...synonyms].join("|"),
            wrong: [],
            explanation_fa: `املا: ${typeWord.english}.${synonyms.length ? ` این‌ها هم درست‌اند: ${synonyms.join("، ")}.` : ""} ${explanation(typeWord)}`,
          })
        );
      }
      if (listenTypeWord)
        parts.spelling.push(
          row({
            original_id: `openjam:${listenTypeWord.id}`,
            type: "LISTEN_TYPE",
            question: `Schreibe auf Englisch: „${listenTypeWord.meaningFa}“`,
            answer: listenTypeWord.english,
            wrong: [],
            explanation_fa: `املا: ${listenTypeWord.english}. ${explanation(listenTypeWord)}`,
          })
        );

      lessons.push({ unit, level, lesson, parts });
    });
  }

  return lessons;
};

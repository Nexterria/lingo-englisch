import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  aiPairs,
  parseAnswer,
  parseReview,
  rejectReason,
} from "../scripts/import/ai-sentences";
import { checkSentence, practiceSentence } from "../scripts/import/known-words";
import { buildVocabularyLessons, type Word } from "../scripts/import/openjam";
import { grammarLevel } from "../scripts/import/sentence-grammar";
import {
  patternSentences,
  withMy,
  withYour,
} from "../scripts/import/sentence-patterns";
import { checkGenerated } from "../scripts/import/sentence-report";

const sentencesOf = (english: string, meaningFa: string) =>
  patternSentences({ english, meaningFa }).map((s) => `${s.en} = ${s.fa}`);

test("patterns: three words of every group", () => {
  const expected: [string, string, string][] = [
    // things
    ["pen", "خودکار", "I need a pen. = به یک خودکار نیاز دارم."],
    ["umbrella", "چتر", "I need an umbrella. = به یک چتر نیاز دارم."],
    ["key", "کلید", "Where is the key? = کلید کجاست؟"],
    // clothes
    ["hat", "کلاه", "I like this hat. = این کلاه را دوست دارم."],
    ["shirt", "پیراهن", "I want to buy a shirt. = می‌خواهم یک پیراهن بخرم."],
    ["skirt", "دامن", "I like this skirt. = این دامن را دوست دارم."],
    // places
    ["station", "ایستگاه", "Where is the station? = ایستگاه کجاست؟"],
    ["bank", "بانک", "Is there a bank near here? = این نزدیکی بانک هست؟"],
    ["bathroom", "دستشویی", "Where is the bathroom? = دستشویی کجاست؟"],
    // body
    ["leg", "پا", "My leg hurts. = پایم درد می‌کند."],
    ["hand", "دست", "My hand hurts. = دستم درد می‌کند."],
    ["shoulder", "شانه", "My shoulder hurts. = شانه‌ام درد می‌کند."],
    // food and drink
    ["tea", "چای", "I would like some tea, please. = لطفاً کمی چای می‌خواهم."],
    ["apple", "سیب", "I would like an apple, please. = لطفاً یک سیب می‌خواهم."],
    ["bread", "نان", "The bread is very good. = نان خیلی خوب است."],
    // jobs
    ["teacher", "معلم", "My brother is a teacher. = برادرم معلم است."],
    ["nurse", "پرستار", "The nurse is very nice. = پرستار خیلی مهربان است."],
    ["engineer", "مهندس", "My sister is an engineer. = خواهرم مهندس است."],
    // family
    ["father", "پدر", "This is my father. = این پدرم است."],
    ["aunt", "خاله", "This is my aunt. = این خاله‌ام است."],
    ["uncle", "عمو", "Where is your uncle? = عمویت کجاست؟"],
    // animals
    ["dog", "سگ", "I have a dog. = من یک سگ دارم."],
    ["lion", "شیر", "Look at the lion! = به شیر نگاه کن!"],
    ["bird", "پرنده", "Where is the bird? = پرنده کجاست؟"],
    // adjectives
    ["cold", "سرد", "It is cold today. = امروز هوا سرد است."],
    ["small", "کوچک، محدود", "The room is very small. = اتاق خیلی کوچک است."],
    ["hungry", "گرسنه", "I am very hungry. = من خیلی گرسنه هستم."],
  ];
  for (const [english, fa, sentence] of expected)
    assert.ok(
      sentencesOf(english, fa).includes(sentence),
      `${sentence} missing in ${sentencesOf(english, fa).join(" | ")}`
    );
});

test("patterns: no nonsense", () => {
  for (const english of ["neck", "leg", "ghost", "tiger", "teacher", "bank"])
    assert.ok(
      !patternSentences({ english, meaningFa: "گردن" }).some((s) =>
        s.en.startsWith("I need")
      ),
      english
    );
  assert.deepEqual(sentencesOf("ghost", "روح"), []);
  assert.deepEqual(sentencesOf("ability", "توانایی"), []);
});

test("Persian endings for my and your", () => {
  assert.deepEqual(["دست", "پا", "بازو", "شانه", "بینی"].map(withMy), [
    "دستم",
    "پایم",
    "بازویم",
    "شانه‌ام",
    "بینی‌ام",
  ]);
  assert.deepEqual(["دست", "پا", "معده"].map(withYour), [
    "دستت",
    "پایت",
    "معده‌ات",
  ]);
});

test("grammar of a sentence by level", () => {
  const headwords = new Set(["morning", "interesting", "open", "left"]);
  const level = (s: string) => grammarLevel(s, headwords);
  assert.equal(level("I take a bath every morning."), "A1");
  assert.equal(level("I would like some tea, please."), "A1");
  assert.equal(level("When do you get up?"), "A1");
  assert.equal(level("This book is interesting."), "A1");
  assert.equal(level("I went home yesterday."), "A2");
  assert.equal(level("She is working today."), "A2");
  assert.equal(level("I washed my car."), "A2");
  assert.equal(level("I stay home because I am sick."), "B1");
  assert.equal(level("Have you ever seen this film?"), "B1");
  assert.equal(level("The house was built last year."), "B2");
  assert.equal(level("I would help you."), "B2");
});

const word = (
  english: string,
  level: string,
  partOfSpeech: string,
  category: string,
  meaningFa: string,
  forms: string[] = []
): Word => ({
  id: english,
  english,
  level,
  category,
  partOfSpeech,
  ipa: null,
  audioUrl: null,
  meaningFa,
  otherMeaningsFa: [],
  meaningSource: "openjam",
  definitionEn: "",
  exampleEn: null,
  exampleFa: null,
  exampleTranslationFa: null,
  emoji: null,
  rank: 1,
  forms,
  source: "openjam",
  originalId: null,
  validationStatus: "unverified",
});

const words = [
  word("need", "A1", "verb", "abstract", "نیاز داشتن", ["needs"]),
  word("hurt", "A1", "verb", "emotion", "درد کشیدن", ["hurts"]),
  word("take", "A1", "verb", "emotion", "گرفتن", ["takes", "took"]),
  word("evening", "A1", "noun", "emotion", "عصر", ["evenings"]),
  {
    ...word("bath", "A1", "noun", "body", "حمام", ["baths"]),
    exampleEn: "She soaked the etching in an acid bath.",
  },
  word("leg", "A1", "noun", "body", "پا", ["legs"]),
  word("neck", "A1", "noun", "body", "گردن", ["necks"]),
  word("key", "A1", "noun", "home", "کلید", ["keys"]),
  word("pen", "A1", "noun", "home", "خودکار", ["pens"]),
  word("chair", "A1", "noun", "home", "صندلی", ["chairs"]),
];
const lexicon = {
  dictionary: new Set(words.flatMap((w) => [w.english, ...w.forms])),
  headwords: new Set(words.map((w) => w.english)),
};
const build = () =>
  buildVocabularyLessons(words, {
    course: "Englisch",
    wordsPerLesson: 6,
    maxWordsPerTopic: 60,
    lexicon,
    aiSentences: [
      {
        en: "I take a bath every evening.",
        fa: "هر شب حمام می‌کنم.",
        level: "A1",
        origin: "ai",
      },
      // "hot" is taught nowhere
      {
        en: "The bath is hot.",
        fa: "حمام داغ است.",
        level: "A1",
        origin: "ai",
      },
    ],
  });

test("lessons: only known words, a new word in every sentence", () => {
  const all: string[] = [];
  for (const lesson of build())
    for (const row of Object.values(lesson.parts).flat()) {
      const sentence = practiceSentence(row);
      if (!sentence) continue;
      all.push(sentence);
      const check = checkSentence(
        sentence,
        lesson.level,
        lesson.vocabulary,
        lexicon
      );
      assert.ok(check.ok, `${sentence} ${JSON.stringify(check)}`);
    }
  assert.ok(all.includes("I take a bath every evening."));
  assert.ok(all.some((s) => /^(My leg hurts\.|Does your leg hurt\?)$/.test(s)));
  assert.ok(!all.includes("I need a neck."));
  assert.ok(!all.includes("The leg is new."));
  assert.ok(!all.some((s) => /acid bath|bath is hot/.test(s)));
  // "need" comes in the last lesson, so "I need a pen." is not possible yet
  assert.ok(!all.some((s) => s.startsWith("I need")));
  assert.ok(
    all.includes("Where is the key?") || all.includes("Where is the pen?")
  );
});

test("lessons: building a sentence shows its translation, tiles are known", () => {
  const lessons = build();
  const rows = lessons.flatMap((l) => Object.values(l.parts).flat());
  const order = rows.filter((r) => r.type === "ORDER");
  assert.ok(order.length > 0);
  for (const r of order) assert.match(r.question, /^[^A-Za-z]+$/);
  // the seed refuses sentences of one word
  for (const r of [...order, ...rows.filter((r) => r.type === "TRANSLATE")])
    assert.ok(r.answer.trim().split(/\s+/).length >= 2, r.answer);
  for (const l of lessons)
    for (const r of l.parts.translation)
      if (/^[A-Z]/.test(r.answer))
        for (const tile of r.wrong) assert.ok(l.vocabulary.known.has(tile));
});

test("AI answers are checked before they are used", () => {
  assert.equal(
    parseAnswer('Here:\n```json\n[{"word":"leg","en":"x","fa":"y"}]\n```')
      .length,
    1
  );
  assert.deepEqual(parseAnswer("[broken"), []);

  const lesson = build().find((l) => l.lesson.includes("leg"))!;
  const leg = words.find((w) => w.english === "leg")!;
  const reason = (en: string, fa: string, used = new Set<string>()) =>
    rejectReason({ en, fa }, leg, "A1", lesson.vocabulary, lexicon, used);
  const fa = "پایم درد می‌کند.";
  assert.equal(reason("My leg hurts.", fa), null);
  assert.equal(
    reason("My leg hurts.", fa, new Set(["my leg hurts."])),
    "duplicate"
  );
  assert.equal(reason("My leg hurts.", "پایم hurts."), "persian");
  assert.equal(reason("My leg hurts.", "اون پاش درد داره."), "persian");
  assert.equal(reason("My neck hurts.", fa), "word");
  assert.equal(reason("My leg is broken.", fa), "unknown");
  assert.equal(reason("My leg and my neck and I.", fa), "length");
  assert.equal(reason("My legs took it.", fa), "grammar");
});

test("only sentences of the second reading get into the lessons", () => {
  assert.deepEqual([...parseReview("Bad: [2, 5]", 6)!], [2, 5]);
  assert.equal(parseReview("[]", 6)!.size, 0);
  assert.equal(parseReview("[9]", 6), null);
  assert.equal(parseReview("all good", 6), null);
  const pairs = aiPairs({
    "leg::A1": [
      { en: "My leg hurts.", fa: "پایم درد می‌کند.", model: "m", reread: true },
      { en: "The leg is new.", fa: "پا نو است.", model: "m" },
    ],
  });
  assert.deepEqual(
    pairs.map((p) => p.en),
    ["My leg hurts."]
  );
});

// After pnpm content:import: every generated sentence of the real course
const generated = path.join(process.cwd(), "content", "generated");
test(
  "generated lessons: every sentence passes on every level",
  { skip: !existsSync(path.join(generated, "vocabulary.csv")) },
  () => {
    const results = checkGenerated(generated).filter((r) => r.source !== "own");
    assert.ok(results.length > 1000);
    assert.deepEqual(
      results.filter((r) => !r.ok).map((r) => `${r.level} ${r.sentence}`),
      []
    );
    for (const r of results)
      assert.doesNotMatch(r.sentence, /need a neck|leg is new|acid bath/i);
  }
);

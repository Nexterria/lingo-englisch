import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { parseResponse, requestBody } from "../scripts/import/google-translate";
import {
  chooseMeaning,
  loadExcludedWords,
  commonness,
  loadMeaningOverrides,
} from "../scripts/import/meanings";
import {
  englishKeys,
  meaningsOfEntry,
  reverseIndex,
} from "../scripts/import/wiktionary";

// openjam's senses as they are (WordNet order)
const lazy = [
  { pos: "adjective", fa: "آهسته و ملایم", order: 1 },
  { pos: "adjective", fa: "تنبل، بی‌انگیزه برای کار", order: 2 },
];
const shy = [
  { pos: "verb", fa: "غافلگیر شدن، ناگهان ترسیدن", order: 1 },
  { pos: "adjective", fa: "کمرو، خجالتی، فاقد اعتماد به نفس", order: 1 },
  { pos: "verb", fa: "پرتاب کردن، انداختن", order: 2 },
];

test("CEFR-J part of speech wins over openjam's first sense", () => {
  const c = chooseMeaning({ senses: shy, cefrPos: ["adjective"] })!;
  assert.equal(c.pos, "adjective");
  assert.equal(c.fa, "کمرو، خجالتی، فاقد اعتماد به نفس");
  assert.equal(c.senseIndex, 1);
  assert.ok(c.others.includes("غافلگیر شدن، ناگهان ترسیدن"));
});

test("Wiktionary's first meaning picks the matching openjam sense", () => {
  const c = chooseMeaning({
    senses: lazy,
    wiktionary: [{ pos: "adjective", fa: ["تنبل"] }],
  })!;
  assert.equal(c.fa, "تنبل، بی‌انگیزه برای کار");
  assert.equal(c.senseIndex, 1);
  assert.equal(c.source, "openjam");
  assert.deepEqual(c.others, ["آهسته و ملایم"]);
});

test("Wiktionary's words are used when openjam has no such sense", () => {
  const c = chooseMeaning({
    senses: [
      {
        pos: "noun",
        fa: "خیال یا یادی که آزاردهنده و پریشان کننده باشد",
        order: 1,
      },
    ],
    wiktionary: [{ pos: "noun", fa: ["روح", "شبح"] }],
  })!;
  assert.equal(c.fa, "روح، شبح");
  assert.equal(c.source, "wiktionary");
});

test("own corrections always win", () => {
  const c = chooseMeaning({
    senses: lazy,
    override: { pos: "adjective", fa: "تنبل" },
  })!;
  assert.equal(c.fa, "تنبل");
  assert.equal(c.source, "override");
  assert.equal(c.senseIndex, 1); // example of the matching sense
});

test("without other signals openjam's order stays", () => {
  assert.equal(chooseMeaning({ senses: lazy })!.fa, "آهسته و ملایم");
});

test("reads the corrections file", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "lingo-"));
  const file = path.join(dir, "o.csv");
  writeFileSync(file, "# note\nenglish,pos,meaning_fa\nLazy,adjective,تنبل\n");
  assert.deepEqual(loadMeaningOverrides(file).get("lazy"), {
    pos: "adjective",
    fa: "تنبل",
    example: undefined,
  });
});

test("Wiktextract entry: Persian translations in Wiktionary's order", () => {
  const m = meaningsOfEntry({
    word: "ghost",
    lang_code: "en",
    pos: "noun",
    translations: [
      { code: "fa", word: "روح", sense: "spirit appearing after death" },
      { code: "de", word: "Geist", sense: "spirit appearing after death" },
      { code: "fa", word: "شبح", sense: "spirit appearing after death" },
      { code: "fa", word: "نویسندهٔ سایه", sense: "ghostwriter" },
      { code: "fa", word: "ruh", sense: "ghostwriter" },
    ],
  });
  assert.deepEqual(m, [
    { pos: "noun", fa: ["روح", "شبح"] },
    { pos: "noun", fa: ["نویسندهٔ سایه"] },
  ]);
  const adj = meaningsOfEntry({
    word: "lazy",
    lang_code: "en",
    pos: "adj",
    senses: [{ translations: [{ lang_code: "fa", word: "تنبل" }] }],
  });
  assert.deepEqual(adj, [{ pos: "adjective", fa: ["تنبل"] }]);
});

test("Google answer is read in order, errors are reported", () => {
  assert.deepEqual(requestBody(["Hi"]), {
    q: ["Hi"],
    source: "en",
    target: "fa",
    format: "text",
  });
  assert.deepEqual(
    parseResponse({ data: { translations: [{ translatedText: "سلام " }] } }, 1),
    ["سلام"]
  );
  assert.throws(
    () => parseResponse({ error: { message: "API key not valid" } }, 1),
    /API key not valid/
  );
});

test("same CEFR-J level for two parts of speech: Wiktionary decides", () => {
  const run = [
    { pos: "noun", fa: "امتیاز در بیسبال", order: 1 },
    { pos: "verb", fa: "دویدن", order: 1 },
  ];
  const c = chooseMeaning({
    senses: run,
    cefrPos: ["noun", "verb"],
    wiktionary: [{ pos: "verb", fa: ["دویدن"] }],
  })!;
  assert.equal(c.fa, "دویدن");
});

test("openjam describes the meaning: Wiktionary's word is learned", () => {
  const c = chooseMeaning({
    senses: [{ pos: "noun", fa: "قایق کوچک برای سفر در آب", order: 1 }],
    wiktionary: [{ pos: "noun", fa: ["قایق", "کشتی"] }],
  })!;
  assert.equal(c.fa, "قایق، کشتی");
  assert.equal(c.senseIndex, 0);
});

test("rare or old words are left out, common ones come first", () => {
  const freq = new Map([
    ["شکلات", 900],
    ["شوکولات", 3],
    ["درس", 5000],
    ["خواند", 300],
  ]);
  assert.equal(commonness("درس خواندن", freq), 300); // infinitive → past
  const choc = chooseMeaning({
    senses: [
      { pos: "noun", fa: "نوشیدنی گرم از پودر کاکائو، شیر و شکر", order: 1 },
    ],
    wiktionary: [
      { pos: "noun", fa: ["شوکولات", "شکلات", "کاکاؤ"], reverse: true },
    ],
    freq,
  })!;
  assert.equal(choc.fa, "شکلات، شوکولات");
  const study = chooseMeaning({
    senses: [
      {
        pos: "verb",
        fa: "دانشجو بودن؛ یک دوره تحصیلی را دنبال کردن",
        order: 1,
      },
    ],
    wiktionary: [{ pos: "verb", fa: ["درآموختن"] }],
    freq,
  })!;
  // "درآموختن" is not in use, so openjam's meaning stays
  assert.equal(study.source, "openjam");
});

test("Persian dictionary read the other way round", () => {
  const idx = reverseIndex([
    { word: "شکلات", pos: "noun", senses: [{ glosses: ["chocolate"] }] },
    {
      word: "رسیدن",
      pos: "verb",
      senses: [{ glosses: ["to arrive; to reach"] }],
    },
    {
      word: "آمدن",
      pos: "verb",
      senses: [{ glosses: ["to come"] }, { glosses: ["to arrive"] }],
    },
  ]);
  assert.deepEqual(idx.chocolate, [
    { pos: "noun", fa: ["شکلات"], reverse: true },
  ]);
  assert.deepEqual(idx.arrive, [
    { pos: "verb", fa: ["رسیدن"], reverse: true },
    { pos: "verb", fa: ["آمدن"], reverse: true },
  ]);
  assert.deepEqual(englishKeys("to arrive (somewhere); the house"), [
    "arrive",
    "house",
  ]);
});

test("the correction files are clean", () => {
  const overrides = loadMeaningOverrides();
  assert.ok(overrides.size > 1000);
  for (const [word, { fa, pos, example }] of overrides) {
    assert.ok(pos, word);
    // no Latin, Cyrillic or other letters in a Persian meaning
    // (the base form in brackets is allowed: "(گذشتهٔ fall)")
    const persian = fa.replace(/\((گذشتهٔ|جمع) [a-z]+\)/, "");
    assert.match(persian, /^[\u0600-\u06FF\u200c\s().؟]+$/, word);
    if (example)
      assert.match(example.toLowerCase(), new RegExp(`\\b${word}`), word);
  }
  const excluded = loadExcludedWords();
  assert.equal(excluded.get("john"), "all");
  // rude words stay in the dictionary, but not in the lessons
  assert.equal(excluded.get("bum"), "lessons");
});

test("a correction decides about the part of speech, too", () => {
  const c = chooseMeaning({
    senses: [{ pos: "noun", fa: "هلیوم", index: 0 }] as never,
    override: { pos: "pronoun", fa: "او" },
  })!;
  assert.deepEqual([c.pos, c.fa, c.senseIndex], ["pronoun", "او", -1]);
});

test("rude side meanings are left out", () => {
  const c = chooseMeaning({
    senses: [
      { pos: "noun", fa: "قورباغه", order: 0 },
      { pos: "noun", fa: "فرانسوی‌تبار", order: 1 },
      { pos: "noun", fa: "دوزیست", order: 2 },
    ],
  })!;
  assert.deepEqual(c.others, ["دوزیست"]);
});

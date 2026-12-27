import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { parseResponse, requestBody } from "../scripts/import/google-translate";
import {
  chooseMeaning,
  loadMeaningOverrides,
} from "../scripts/import/meanings";
import { meaningsOfEntry } from "../scripts/import/wiktionary";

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

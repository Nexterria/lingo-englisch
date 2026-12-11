import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCefrjGrammarRows,
  buildGrammarTopics,
  parseGrammarCsv,
} from "./grammar-content";

test("grammar CSV builds topics with examples and mistakes", () => {
  const csv = `kind,slug,level,title_en,title_fa,title_de,summary_fa,explanation_fa,en,fa,note_fa,wrong_en,right_en,why_fa,source,status
topic,present-simple,A1,Present simple,حال ساده,Präsens,خلاصه,توضیح,,,,,,,own,unverified
example,present-simple,,,,,,,She works every day.,او هر روز کار می‌کند.,مثال,,,,"tatoeba",unverified
mistake,present-simple,,,,,,,,,,She go to school.,She goes to school.,برای he/she/it باید s بیاید,own,unverified
`;
  const rows = parseGrammarCsv(csv);
  const topics = buildGrammarTopics(rows, "grammar.csv");

  assert.equal(topics.length, 1);
  assert.equal(topics[0].slug, "present-simple");
  assert.equal(topics[0].examples.length, 1);
  assert.equal(topics[0].mistakes.length, 1);
});

test("grammar CSV rejects example rows for unknown topics", () => {
  const csv = `kind,slug,level,title_en,title_fa,title_de,summary_fa,explanation_fa,en,fa,source,status
example,missing-topic,,,,,,,I am here.,من اینجا هستم.,own,unverified
`;
  const rows = parseGrammarCsv(csv);
  assert.throws(() => buildGrammarTopics(rows, "grammar.csv"));
});

test("CEFR-J grammar rows are grouped and slugged", () => {
  const csv = `ID,Grammatical Item,Sentence Type,CEFR-J Level
G001,Present simple,affirmative,A1
G002,Present simple,negative,A2
G010,Past simple,affirmative,A2
`;
  const rows = buildCefrjGrammarRows(csv, "cefrj-grammar");

  assert.ok(rows.some((row) => row.slug === "present-simple"));
  const present = rows.find((row) => row.slug === "present-simple");
  assert.equal(present?.level, "A1");
  assert.equal(present?.source, "cefrj-grammar");
});

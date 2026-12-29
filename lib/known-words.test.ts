import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkSentence,
  coverage,
  lessonVocabularies,
  practiceSentence,
  sentenceLength,
  unknownWords,
  withPhrase,
} from "../scripts/import/known-words";

const word = (english: string, ...forms: string[]) => ({ english, forms });
const lessons = [
  { words: [word("need", "needs", "needed"), word("pen", "pens")] },
  { words: [word("leg", "legs"), word("hurt", "hurts")] },
];
const walk = () => lessonVocabularies(lessons);
const dictionary = new Set(["monday", "leg", "pen", "etching"]);

test("known words grow from lesson to lesson, with their forms", () => {
  const [first, second] = walk();
  assert.equal(coverage("She needs two pens.", first.known), 1);
  assert.deepEqual(unknownWords("My leg hurts.", first.known, dictionary), [
    "leg",
    "hurts",
  ]);
  assert.equal(coverage("My leg hurts.", first.known), 1 / 3);
  assert.equal(coverage("My leg hurts.", second.known), 1);
  assert.equal(coverage("I need a pen.", second.known), 1);
});

test("adjectives of function-words.ts are not known from the start", () => {
  const [{ known }] = walk();
  assert.deepEqual(unknownWords("I am tired.", known, dictionary), ["tired"]);
});

test("contractions, numbers and names are fine, other words are not", () => {
  const [{ known }] = walk();
  const unknown = (s: string) => unknownWords(s, known, dictionary);
  assert.deepEqual(unknown("I don't need 3 pens, and she can't."), []);
  assert.deepEqual(unknown("It’s Sara’s pen."), []);
  assert.deepEqual(unknown("I need it on Monday."), ["monday"]);
  assert.deepEqual(unknown("Etching is this."), ["etching"]);
});

test("a sentence needs known words, a new word and the right length", () => {
  const [, { known, fresh }] = walk();
  const check = (s: string, level = "A1") =>
    checkSentence(
      s,
      level,
      { known, fresh },
      { dictionary, headwords: new Set() }
    );
  assert.equal(check("My leg hurts.").ok, true);
  assert.equal(check("I need a pen.").noNewWord, true);
  assert.equal(check("My leg hurts and I need you.").tooLong, true);
  assert.equal(check("My leg hurts and I need you.", "A2").ok, true);
  assert.equal(sentenceLength("I don't know – really!"), 4);
});

test("finds the English sentence of an exercise", () => {
  const base = { type: "SELECT" as const, answer: "bigger" };
  assert.equal(
    practiceSentence({
      ...base,
      question: "Fülle die Lücke: This one is ___ than that one. („big“, بزرگ)",
    }),
    "This one is bigger than that one."
  );
  assert.equal(
    practiceSentence({
      type: "TRANSLATE",
      question: "پایم درد می‌کند.",
      answer: "My leg hurts.",
    }),
    "My leg hurts."
  );
  assert.equal(
    practiceSentence({ ...base, question: "Was bedeutet „big“?" }),
    null
  );
});

test("a phrase counts as something new, its other words do not", () => {
  const [lesson] = walk();
  const phrase = withPhrase(lesson, "come from");
  assert.deepEqual(unknownWords("Where do you come from?", phrase.known), []);
  assert.deepEqual(unknownWords("I come home.", phrase.known), ["home"]);
});

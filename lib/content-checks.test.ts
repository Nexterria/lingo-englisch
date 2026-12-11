import assert from "node:assert/strict";
import test from "node:test";

import { collectContentNotes, hasAAnPluralViolation } from "./content-checks";

test("detects plural after indefinite article", () => {
  assert.equal(hasAAnPluralViolation("I have a books."), true);
  assert.equal(hasAAnPluralViolation("I have a book."), false);
});

test("flags duplicate options and ambiguous distractors", () => {
  const notes = collectContentNotes(
    {
      type: "SELECT",
      question: "Welches Wort bedeutet „انسان“?",
      options: [
        { text: "person", correct: true, position: -1 },
        { text: "human", correct: false, position: -1 },
        { text: "human", correct: false, position: -1 },
      ],
    },
    {
      knownEnglishWords: null,
      meaningByEnglish: new Map([
        ["person", "انسان"],
        ["human", "انسان"],
      ]),
    }
  );
  assert.ok(notes.includes("Antwortmöglichkeit doppelt"));
  assert.ok(
    notes.includes("Ablenker hat dieselbe persische Bedeutung wie die richtige Antwort")
  );
});

test("flags verb-like Persian meaning in adjective sentence", () => {
  const notes = collectContentNotes(
    {
      type: "SELECT",
      question: "Fülle die Lücke: This one is ___ than that one. („famous“, مشهور شدن)",
      options: [
        { text: "more famous", correct: true, position: -1 },
        { text: "famouser", correct: false, position: -1 },
      ],
    },
    {
      knownEnglishWords: null,
      meaningByEnglish: new Map(),
    }
  );
  assert.ok(notes.includes("verbale Bedeutung in Adjektiv-Satz"));
});

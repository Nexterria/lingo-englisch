import assert from "node:assert/strict";
import { test } from "node:test";

import { englishText, exerciseSentence, speechChunks } from "./spoken-text";

test("the whole sentence of an exercise is read aloud", () => {
  const en = "My leg hurts.";
  const fa = "پایم درد می‌کند.";
  const of = (type: string, question: string, answer: string) =>
    exerciseSentence({ type, question, answer });
  assert.equal(of("TRANSLATE", en, fa), en);
  assert.equal(of("TRANSLATE", fa, en), en);
  assert.equal(of("ORDER", fa, en), en);
  assert.equal(of("ORDER", fa, "My leg hurts"), en);
  assert.equal(
    of("ORDER", "حمام لازم داری؟", "Do you need a bath"),
    "Do you need a bath?"
  );
  assert.equal(of("SELECT", "Fülle die Lücke: My ___ hurts.", "leg"), en);
  assert.equal(
    of("SELECT", "Fülle die Lücke: It is ___. („big“, بزرگ)", "bigger|big"),
    "It is bigger."
  );
  assert.equal(of("SELECT", "Welches Wort bedeutet „پا“?", "leg"), null);
  assert.equal(of("TYPE", "Schreibe auf Englisch: „پا“", "leg"), null);
});

test("chat: only the English text is read aloud", () => {
  assert.equal(englishText("سلام! چطوری؟"), "");
  assert.equal(
    englishText("**I went home.**\nفعل went گذشتهٔ go است.\nHow are you?"),
    "I went home. went. go. How are you?"
  );
  assert.equal(englishText("1. bath (حمام)"), "bath.");
});

test("long texts are read sentence by sentence", () => {
  assert.deepEqual(speechChunks("One. Two."), ["One. Two."]);
  assert.deepEqual(speechChunks("One is 1.5 long. Two? Three", 5), [
    "One is 1.5 long.",
    "Two?",
    "Three",
  ]);
});

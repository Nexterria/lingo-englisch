import assert from "node:assert/strict";
import test from "node:test";

import {
  buildVocabRound,
  mainMeaning,
  seededRandom,
  usableWord,
  type QuizWord,
} from "./vocab-quiz";

const text = {
  meaningOf: (e: string) => `meaning of ${e}`,
  wordFor: (p: string) => `word for ${p}`,
  typeWord: (p: string) => `type ${p}`,
  match: "match",
};

const W = (id: number, english: string, meaningFa: string, audio = true) => ({
  id,
  english,
  meaningFa,
  audioUrl: audio ? `/a/${english}.mp3` : null,
});

const words: QuizWord[] = [
  W(1, "house", "خانه، منزل"),
  W(2, "cat", "گربه"),
  W(3, "dog", "سگ"),
  W(4, "lazy", "تنبل"),
  W(5, "book", "کتاب"),
  W(6, "water", "آب", false),
  W(7, "sun", "خورشید"),
  W(8, "moon", "ماه"),
  W(9, "tree", "درخت"),
  W(10, "bread", "نان"),
  W(11, "centimeter", "واحد طول متری برابر با یک صدم متر"),
  W(12, "home", "خانه"),
];

test("main meaning and usable words", () => {
  assert.equal(mainMeaning("خانه، منزل (مسکونی)"), "خانه");
  assert.equal(usableWord(words[10]), false); // description
  assert.equal(usableWord(words[0]), true);
});

test("a round: only words, mixed kinds, a match at the end", () => {
  const round = buildVocabRound({
    words,
    pool: words,
    text,
    random: seededRandom(7),
  });
  assert.ok(round.length >= 10);
  const kinds = new Set(round.map((c) => c.type));
  for (const kind of ["SELECT", "TYPE", "LISTEN", "MATCH"])
    assert.ok(kinds.has(kind as never), kind);
  assert.equal(round.at(-1)!.type, "MATCH");
  assert.ok(!round.some((c) => c.question.includes("واحد طول")));

  for (const c of round) {
    if (c.type === "MATCH") {
      const pairs = c.challengeOptions.map((o) => o.text);
      assert.ok(pairs.length >= 4 && pairs.length <= 5);
      assert.ok(pairs.every((p) => /^[a-z]+=\S/.test(p)));
      continue;
    }
    assert.ok(c.wordId, "every word exercise knows its word");
    const correct = c.challengeOptions.filter((o) => o.correct);
    assert.equal(correct.length, 1);
    if (c.type === "TYPE") continue;
    // no two buttons alike, and "home" is never a wrong choice for "house"
    const labels = c.challengeOptions.map((o) => o.text);
    assert.equal(new Set(labels).size, labels.length);
    if (c.wordId === 1) assert.ok(!labels.includes("home"));
  }
  // every word can be heard; before checking only where it gives nothing away
  for (const c of round.filter((c) => c.type !== "MATCH")) {
    assert.ok(c.speak?.text);
    assert.equal(
      c.speak!.afterCheck,
      !c.question.startsWith("meaning of"),
      c.question
    );
  }
  // listening only with audio
  assert.ok(
    round
      .filter((c) => c.type === "LISTEN")
      .every((c) => c.challengeOptions.find((o) => o.correct)!.audioSrc)
  );
  // option ids are unique and negative (not in the database)
  const ids = round.flatMap((c) => c.challengeOptions.map((o) => o.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id < 0));
});

test("same seed, same round; too few words, no round", () => {
  const a = buildVocabRound({
    words,
    pool: words,
    text,
    random: seededRandom(3),
  });
  const b = buildVocabRound({
    words,
    pool: words,
    text,
    random: seededRandom(3),
  });
  assert.deepEqual(a, b);
  assert.deepEqual(
    buildVocabRound({
      words: words.slice(0, 1),
      pool: words.slice(0, 1),
      text,
      random: seededRandom(1),
    }),
    []
  );
});

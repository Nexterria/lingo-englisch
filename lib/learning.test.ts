import assert from "node:assert/strict";
import test from "node:test";

import { parseJson } from "./ai/json";
import { readMissionReply } from "./ai/mission-prompt";
import { nextStep, planDailyMission } from "./daily-mission";
import { BOSS_HP, buildGame, gameXp } from "./games";
import { milestone } from "./milestones";
import { scheduleReview } from "./srs";
import { seededRandom, type QuizWord } from "./vocab-quiz";
import {
  dueText,
  exerciseWord,
  mistakeChallenge,
  usableMistake,
  wordChallenge,
  wordStage,
} from "./word-review";

const words: QuizWord[] = [
  ["house", "خانه، منزل"],
  ["home", "خانه"],
  ["dog", "سگ"],
  ["cat", "گربه"],
  ["tree", "درخت"],
  ["small", "کوچک"],
  ["little", "کم، کوچک"],
  ["water", "آب"],
].map(([english, meaningFa], id) => ({ id, english, meaningFa, audioUrl: null }));

const text = {
  meaningOf: (w: string) => w,
  wordFor: (w: string) => w,
  typeWord: (w: string) => w,
  match: "",
};

test("a word comes back after 1, 6 and then more days", () => {
  let card = { ease: 2500, intervalDays: 0, reps: 0, lapses: 0 };
  const days: number[] = [];
  for (let i = 0; i < 4; i++) {
    const next = scheduleReview(card, 4);
    days.push(next.intervalDays);
    card = next;
  }
  assert.deepEqual(days.slice(0, 2), [1, 6]);
  assert.ok(days[2] >= 14 && days[3] > days[2]);
  assert.deepEqual([wordStage(1), wordStage(6), wordStage(days[2])], ["new", "growing", "kept"]);
});

test("tomorrow means tomorrow morning, a wrong answer means now", () => {
  const now = new Date("2026-12-30T21:30:00Z");
  const start = { ease: 2500, intervalDays: 0, reps: 0, lapses: 0 };
  assert.equal(dueText(scheduleReview(start, 4, now)), "2026-12-31T03:00:00.000Z");
  assert.ok(dueText(scheduleReview(start, 1, now)) <= now.toISOString());
});

test("exercises that count for a word", () => {
  const options = [
    { text: "Dog", correct: true },
    { text: "cat", correct: false },
  ];
  assert.equal(exerciseWord("SELECT", "vocabulary", "…", options), "dog");
  assert.equal(exerciseWord("TYPE", "spelling", "…", options), "dog");
  assert.equal(exerciseWord("ASSIST", "vocabulary", "tree", options), "tree");
  assert.equal(exerciseWord("TYPE", "gap", "…", options), null);
  assert.equal(exerciseWord("MATCH", "vocabulary", "…", options), null);
  assert.equal(
    exerciseWord("ASSIST", "vocabulary", "به فارسی؟", options),
    null
  );
});

test("the review gets harder, choices are never right twice", () => {
  const types = [0, 1, 2, 3, 4, 7].map(
    (reps) =>
      wordChallenge({ id: 5, reps }, words[0], words, text, seededRandom(3), 1).type
  );
  assert.deepEqual(types, ["ASSIST", "ASSIST", "SELECT", "LISTEN", "TYPE", "TYPE"]);
  for (let seed = 1; seed < 40; seed++)
    for (const [word, synonym] of [
      [words[0], "home"],
      [words[5], "little"],
    ] as const) {
      const c = wordChallenge({ id: 5, reps: 2 }, word, words, text, seededRandom(seed), 1);
      const shown = c.challengeOptions.map((o) => o.text);
      assert.ok(!shown.includes(synonym));
      assert.equal(new Set(shown).size, 4);
      assert.equal(c.challengeOptions.filter((o) => o.correct).length, 1);
    }
});

test("only real mistakes become exercises", () => {
  assert.ok(usableMistake("The childs are happy", "The children are happy"));
  assert.ok(!usableMistake("i am fine", "I am fine."));
  assert.ok(!usableMistake("I don't know", "I do not know"));
  assert.ok(!usableMistake("سلام", "Hello there"));
  assert.ok(!usableMistake("I go", null));
});

test("mistakes: choose, build, write", () => {
  const m = { id: 1, wrong: "He go to school", right: "He doesn't go home.", why: null };
  const t = {
    whichIsRight: "?",
    buildRight: (w: string) => w,
    writeRight: (w: string) => w,
  };
  const make = (reps: number) =>
    mistakeChallenge({ ...m, reps }, t, seededRandom(2), 1);
  assert.equal(make(0).type, "SELECT");
  const build = make(1);
  assert.equal(
    build.challengeOptions
      .filter((o) => o.correct)
      .sort((a, b) => a.position - b.position)
      .map((o) => o.text)
      .join(" "),
    "He doesn't go home"
  );
  assert.equal(new Set(build.challengeOptions.map((o) => o.id)).size, build.challengeOptions.length);
  assert.equal(make(2).type, "TYPE");
  assert.equal(make(2).challengeOptions.length, 2);
});

test("JSON from chatty models", () => {
  assert.deepEqual(parseJson('Sure!\n```json\n{"a": "}"}\n``` ok'), { a: "}" });
  assert.equal(parseJson("no json"), null);
  assert.equal(parseJson('{"a": 1'), null);
});

test("mission replies are checked", () => {
  const good = readMissionReply(
    '{"reply":"Tea or coffee?","goals_done":[0,0,9,"1"],"fix":{"wrong":"I wants tea","right":"I want tea","why":"x"}}',
    3
  );
  assert.deepEqual(good?.goals, [0, 1]);
  assert.equal(good?.fix?.right, "I want tea");
  assert.equal(readMissionReply('{"goals_done":[0]}', 3), null);
  assert.equal(readMissionReply('{"reply":"Hi","fix":"none"}', 3)?.fix, undefined);
});

test("daily mission: review, lesson, use", () => {
  const base = { due: 40, reviews: 0, lessons: 0, uses: 0, nextLesson: { id: 1, title: "x" } };
  assert.equal(nextStep(planDailyMission(base)), "review");
  assert.equal(nextStep(planDailyMission({ ...base, reviews: 15 })), "lesson");
  assert.equal(nextStep(planDailyMission({ ...base, due: 0 })), "lesson");
  assert.equal(nextStep(planDailyMission({ ...base, due: 0, lessons: 1 })), "use");
  assert.equal(nextStep(planDailyMission({ ...base, reviews: 20, lessons: 1, uses: 1 })), null);
});

test("there is always a next goal", () => {
  assert.equal(milestone("points", 8875).next, 10000);
  assert.equal(milestone("points", 10000).next, 12500);
  assert.equal(milestone("kept", 0).next, 10);
  assert.equal(milestone("missions", 71).next, 90);
});

test("games", () => {
  for (const game of ["blitz", "duel", "boss"] as const)
    for (const q of buildGame(game, words, words, seededRandom(9))) {
      if (q.kind === "type") assert.equal(q.answer, q.english);
      else assert.equal(q.options.filter((o) => o === q.answer).length, 1);
    }
  const boss = buildGame("boss", words.slice(0, 5), words, seededRandom(1));
  assert.equal(boss.length, BOSS_HP);
  assert.equal(boss.at(-1)?.kind, "type");
  assert.equal(gameXp(100, true), 60);
});

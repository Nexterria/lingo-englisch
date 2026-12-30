import assert from "node:assert/strict";
import test from "node:test";

import { rankOf, reached, weeklyChallenge, weekStart } from "./rewards";

test("ranks grow with the points", () => {
  assert.equal(rankOf(0).rank, 1);
  assert.equal(rankOf(99).missing, 1);
  assert.equal(rankOf(100).rank, 2);
  assert.equal(rankOf(8920).rank, 13);
});

test("the week starts on Monday and only counts its own answers", () => {
  assert.equal(weekStart("2026-12-30"), "2026-12-28");
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  const empty = weeklyChallenge("2026-12-30", []);
  const kind = empty.kinds[0];
  assert.equal(empty.count, 0);
  assert.equal(
    weeklyChallenge("2026-12-30", [
      { kind, activityDate: "2026-12-27" },
      { kind, activityDate: "2026-12-29" },
      { kind: "lesson", activityDate: "2026-12-29" },
    ]).count,
    1
  );
});

test("achievements need their goal", () => {
  const none = { points: 0, kept: 0, lessons: 0, streak: 0, texts: 0, situations: 0, safeTopics: 0, spoken: 0, diary: 0, finals: 0 };
  assert.deepEqual(reached(none), []);
  assert.deepEqual(reached({ ...none, lessons: 44 }), ["first-lesson"]);
});

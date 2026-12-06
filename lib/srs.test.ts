import assert from "node:assert/strict";
import test from "node:test";

import { scheduleReview, type SrsState } from "./srs";

const initial: SrsState = {
  ease: 2500,
  intervalDays: 0,
  reps: 0,
  lapses: 0,
};
const now = new Date("2026-01-01T12:00:00.000Z");

test("a failed answer is due immediately and increases lapses", () => {
  const result = scheduleReview(initial, 1, now);
  assert.equal(result.lastResult, false);
  assert.equal(result.reps, 0);
  assert.equal(result.lapses, 1);
  assert.equal(result.intervalDays, 0);
  assert.equal(result.dueAt.toISOString(), now.toISOString());
});

test("successful answers grow the SM-2 interval", () => {
  const first = scheduleReview(initial, 4, now);
  const second = scheduleReview(first, 4, first.dueAt);
  const third = scheduleReview(second, 4, second.dueAt);

  assert.equal(first.intervalDays, 1);
  assert.equal(second.intervalDays, 6);
  assert.equal(third.intervalDays, 15);
  assert.equal(third.reps, 3);
  assert.equal(third.lapses, 0);
});

test("ease is bounded and invalid grades are rejected", () => {
  const hardState = { ...initial, ease: 1300 };
  assert.equal(scheduleReview(hardState, 0, now).ease, 1300);
  assert.throws(() => scheduleReview(initial, 6, now), RangeError);
});

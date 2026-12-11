import assert from "node:assert/strict";
import test from "node:test";

import { lessonStatuses, normalizePersian } from "./validation";

test("lessons show all content by default", () => {
  assert.equal(lessonStatuses("all"), null);
  assert.equal(lessonStatuses("anything else"), null);
});

test("LESSON_MIN_STATUS filters by review status", () => {
  assert.deepEqual(lessonStatuses("unverified"), ["unverified", "verified"]);
  assert.deepEqual(lessonStatuses("verified"), ["verified"]);
});

test("Arabic yeh and kaf become Persian letters", () => {
  assert.equal(normalizePersian("كتاب علي"), "کتاب علی");
});

test("extra spaces and stray zero-width non-joiners are removed", () => {
  assert.equal(normalizePersian("  می‌‌روم  خانه "), "می‌روم خانه");
  assert.equal(normalizePersian("خانه ‌ما"), "خانه ما");
});

import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeAnswer } from "./answer";

test("Arabic letters count as the Persian ones", () => {
  assert.equal(normalizeAnswer("كتاب"), normalizeAnswer("کتاب"));
  assert.equal(normalizeAnswer("ميز"), normalizeAnswer("میز"));
});

test("harakat, half-spaces and Persian digits are ignored", () => {
  assert.equal(normalizeAnswer("کِتاب"), normalizeAnswer("کتاب"));
  assert.equal(normalizeAnswer("می‌روم"), normalizeAnswer("می روم"));
  assert.equal(normalizeAnswer("۳ سیب"), normalizeAnswer("3 سیب"));
});

test("case, punctuation and spaces are ignored in English", () => {
  assert.equal(
    normalizeAnswer("  Where is the Doctor? "),
    "where is the doctor"
  );
});

test("different words stay different", () => {
  assert.notEqual(normalizeAnswer("کتاب"), normalizeAnswer("کباب"));
});

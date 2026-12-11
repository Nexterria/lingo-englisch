import assert from "node:assert/strict";
import test from "node:test";

import { buildMatchColumns } from "./match-order";

const createRng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const sorted = (values: number[]) => [...values].sort((a, b) => a - b);

for (const size of [4, 5]) {
  test(`MATCH shuffle keeps all pairs for ${size} items`, () => {
    const ids = Array.from({ length: size }, (_, i) => i + 1);
    for (let seed = 1; seed <= 25; seed++) {
      const { englishIds, persianIds } = buildMatchColumns(ids, createRng(seed));
      assert.deepEqual(sorted(englishIds), ids);
      assert.deepEqual(sorted(persianIds), ids);
      assert.ok(englishIds.every((id, i) => id !== persianIds[i]));
    }
  });
}

test("fallback still deranges when rng is pathological", () => {
  const ids = [1, 2, 3, 4];
  const fixed = () => 0;
  const { englishIds, persianIds } = buildMatchColumns(ids, fixed);
  assert.ok(englishIds.every((id, i) => id !== persianIds[i]));
  assert.deepEqual(sorted(englishIds), ids);
  assert.deepEqual(sorted(persianIds), ids);
});

import { normalizeAnswer } from "@/lib/answer";

export type DiffPart = { text: string; state: "ok" | "missing" | "extra" };

const wordsOf = (text: string) =>
  text.split(/\s+/).filter((w) => normalizeAnswer(w));

/**
 * Compares two sentences word by word (longest common part). Case and
 * punctuation do not count. "missing": only in the right sentence, "extra":
 * only in what the learner wrote.
 */
export const diffWords = (right: string, written: string): DiffPart[] => {
  const a = wordsOf(right);
  const b = wordsOf(written);
  const same = (i: number, j: number) =>
    normalizeAnswer(a[i]) === normalizeAnswer(b[j]);
  const length = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      length[i][j] = same(i, j)
        ? length[i + 1][j + 1] + 1
        : Math.max(length[i + 1][j], length[i][j + 1]);
  const parts: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(i, j)) {
      parts.push({ text: a[i++], state: "ok" });
      j++;
    } else if (
      j < b.length &&
      (i === a.length || length[i][j + 1] >= length[i + 1][j])
    )
      parts.push({ text: b[j++], state: "extra" });
    else parts.push({ text: a[i++], state: "missing" });
  }
  return parts;
};

export const sameSentence = (right: string, written: string) =>
  normalizeAnswer(right) === normalizeAnswer(written);

/** At least half of the right sentence was written. */
export const mostlySame = (right: string, written: string) => {
  const wanted = diffWords(right, written).filter((x) => x.state !== "extra");
  return wanted.filter((x) => x.state === "ok").length * 2 >= wanted.length;
};

/**
 * The words of a wrong sentence where the mistake can be tapped: words that
 * do not belong there, and the neighbours of a gap when a word is missing.
 */
export const mistakeSpots = (wrong: string, right: string) => {
  const spots = new Set<number>();
  let index = 0;
  const count = wordsOf(wrong).length;
  const parts = diffWords(right, wrong);
  const replaced = parts.some((p) => p.state === "extra");
  for (const part of parts) {
    if (part.state === "missing") {
      if (!replaced) {
        if (index > 0) spots.add(index - 1);
        if (index < count) spots.add(index);
      }
      continue;
    }
    if (part.state === "extra") spots.add(index);
    index++;
  }
  return spots;
};

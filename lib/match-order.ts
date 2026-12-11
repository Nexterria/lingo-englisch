type Rng = () => number;

const shuffle = <T>(items: T[], rng: Rng) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const hasAlignedPair = (left: number[], right: number[]) =>
  left.some((id, index) => id === right[index]);

/**
 * Random order for MATCH: both columns are shuffled and no pair appears on
 * the same row (derangement). For n <= 1 no derangement is possible.
 */
export const buildMatchColumns = (
  ids: number[],
  rng: Rng = Math.random
): { englishIds: number[]; persianIds: number[] } => {
  const englishIds = shuffle(ids, rng);
  if (englishIds.length <= 1) {
    return { englishIds, persianIds: [...englishIds] };
  }

  let persianIds = shuffle(ids, rng);
  let attempts = 0;
  while (hasAlignedPair(englishIds, persianIds) && attempts < 80) {
    persianIds = shuffle(ids, rng);
    attempts++;
  }

  if (hasAlignedPair(englishIds, persianIds)) {
    // guaranteed derangement fallback for n > 1
    persianIds = [...englishIds.slice(1), englishIds[0]];
  }

  return { englishIds, persianIds };
};

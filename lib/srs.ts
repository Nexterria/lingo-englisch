export type SrsState = {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
};

export type SrsResult = SrsState & {
  dueAt: Date;
  lastResult: boolean;
};

/** SM-2 scheduling with ease stored as an integer scaled by 1000. */
export const scheduleReview = (
  state: SrsState,
  quality: number,
  reviewedAt = new Date()
): SrsResult => {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5)
    throw new RangeError("SM-2 quality must be an integer from 0 to 5.");

  const ease = Math.max(
    1300,
    Math.round(
      state.ease + 1000 * (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    )
  );
  const lastResult = quality >= 3;
  const reps = lastResult ? state.reps + 1 : 0;
  const intervalDays = lastResult
    ? reps === 1
      ? 1
      : reps === 2
        ? 6
        : Math.max(1, Math.round(state.intervalDays * (ease / 1000)))
    : 0;
  const dueAt = new Date(reviewedAt);

  if (intervalDays > 0) dueAt.setUTCDate(dueAt.getUTCDate() + intervalDays);

  return {
    ease,
    intervalDays,
    reps,
    lapses: state.lapses + (lastResult ? 0 : 1),
    dueAt,
    lastResult,
  };
};

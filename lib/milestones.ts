/** Goals that never end: always the next one a little further away. */
export const STEPS = {
  points: [20, 50, 100, 250, 500, 1000, 2500, 5000, 7500, 10000],
  kept: [10, 25, 50, 100, 250, 500, 1000],
  missions: [1, 3, 5, 10, 20, 30, 50],
  bosses: [1, 3, 5, 10, 20, 30],
} as const;

export type MilestoneKind = keyof typeof STEPS;

export const milestone = (kind: MilestoneKind, value: number) => {
  const steps: readonly number[] = STEPS[kind];
  const last = steps[steps.length - 1];
  const stride = last - steps[steps.length - 2];
  let next = steps.find((s) => s > value);
  let reached = steps.filter((s) => s <= value).length;
  if (next === undefined) {
    const more = Math.floor((value - last) / stride);
    next = last + (more + 1) * stride;
    reached += more;
  }
  return { next, reached, percent: (value / next) * 100 };
};

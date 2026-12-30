import type { Skill } from "@/lib/skills";

export type AttemptRow = {
  skill: Skill;
  topic: string | null;
  term: string | null;
  active: boolean;
  correct: boolean;
  activityDate: string;
};

export const TOPIC_STATES = ["locked", "open", "practised", "safe"] as const;
export type TopicState = (typeof TOPIC_STATES)[number];

const SAFE_ATTEMPTS = 8;
const SAFE_DAYS = 2;
const LAST = 10;

const share = (rows: { correct: boolean }[]) =>
  rows.length ? rows.filter((r) => r.correct).length / rows.length : 0;

/**
 * "Safe" needs at least 8 answers on 2 different days and 80 % of the last
 * 10 right: one good round is not enough. `rows` oldest first.
 */
export const topicState = (
  rows: { correct: boolean; activityDate: string }[],
  requirementsMet: boolean
): TopicState => {
  if (rows.length === 0) return requirementsMet ? "open" : "locked";
  const safe =
    rows.length >= SAFE_ATTEMPTS &&
    new Set(rows.map((r) => r.activityDate)).size >= SAFE_DAYS &&
    share(rows.slice(-LAST)) >= 0.8;
  return safe ? "safe" : "practised";
};

/** Practised enough to go on to the topics that build on this one. */
export const topicPassed = (rows: { correct: boolean }[]) =>
  rows.length >= 5 && share(rows.slice(-LAST)) >= 0.6;

/** Weakest grammar topics first: at least 3 answers and under 80 % right. */
export const weakTopics = (rows: AttemptRow[], limit = 3) => {
  const byTopic = new Map<string, AttemptRow[]>();
  for (const row of rows)
    if (row.topic)
      byTopic.set(row.topic, [...(byTopic.get(row.topic) ?? []), row]);
  return [...byTopic]
    .map(([topic, list]) => ({
      topic,
      answers: list.length,
      accuracy: share(list.slice(-LAST)),
    }))
    .filter((w) => w.answers >= 3 && w.accuracy < 0.8)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit);
};

/** Share of right answers in the last 50, or null without any answer. */
export const accuracyOf = (rows: { correct: boolean }[]) =>
  rows.length ? Math.round(share(rows.slice(-50)) * 100) : null;

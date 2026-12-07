export const CHALLENGE_TYPES = [
  "SELECT",
  "ASSIST",
  "ORDER",
  "TYPE",
  "MATCH",
  "LISTEN",
  "LISTEN_TYPE",
  "TRANSLATE",
] as const;

export type ChallengeType = (typeof CHALLENGE_TYPES)[number];

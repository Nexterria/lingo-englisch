/** The six skills of the statistics; four of them have a tile in "Üben". */
export const SKILLS = [
  "vocabulary",
  "grammar",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;
export type Skill = (typeof SKILLS)[number];
export const isSkill = (value: string): value is Skill =>
  (SKILLS as readonly string[]).includes(value);

export const PRACTICE_SKILLS = [
  "reading",
  "listening",
  "speaking",
  "grammar",
] as const;

export const SKILL_EMOJI: Record<Skill, string> = {
  vocabulary: "🃏",
  grammar: "🧩",
  reading: "📖",
  listening: "🎧",
  writing: "✍️",
  speaking: "🗣️",
};

/** Which skill an exercise of a lesson trains, and if it is used actively. */
export const exerciseSkill = (
  type: string,
  part?: string | null
): { skill: Skill; active: boolean } => {
  if (type === "LISTEN") return { skill: "listening", active: false };
  if (type === "LISTEN_TYPE") return { skill: "listening", active: true };
  if (type === "TYPE") return { skill: "writing", active: true };
  if (type === "ORDER" || part === "grammar")
    return { skill: "grammar", active: type === "ORDER" };
  if (type === "TRANSLATE") return { skill: "writing", active: true };
  return { skill: "vocabulary", active: false };
};

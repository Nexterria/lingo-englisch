/** The parts every lesson is made of, in this order. */
export const LESSON_PARTS = [
  "vocabulary",
  "grammar",
  "gap",
  "translation",
  "spelling",
] as const;
export type LessonPart = (typeof LESSON_PARTS)[number];

export const isLessonPart = (value: string): value is LessonPart =>
  (LESSON_PARTS as readonly string[]).includes(value);

/**
 * Part of an exercise without a "part" column (e.g. your own CSV rows),
 * guessed from its type, question and unit.
 */
export const guessPart = (
  type: string,
  question: string,
  unit = ""
): LessonPart => {
  if (type === "TRANSLATE") return "translation";
  if (type === "TYPE" || type === "LISTEN_TYPE") return "spelling";
  if (question.includes("___")) return "gap";
  if (type === "ORDER" || /grammatik/i.test(unit)) return "grammar";
  return "vocabulary";
};

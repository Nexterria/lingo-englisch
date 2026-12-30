import {
  getLearnerLevel,
  getWeakTopics,
} from "@/db/practice";
import { getLearnedWords } from "@/db/queries";

const MAX_WORDS = 80;

/**
 * What the AI may know about the learner: level, some known words and the
 * three weakest topics. Nothing personal, no history.
 */
export const learnerSummary = async () => {
  const [level, weak, learned] = await Promise.all([
    getLearnerLevel(),
    getWeakTopics(),
    getLearnedWords(),
  ]);
  const words = learned.slice(-MAX_WORDS).map((w) => w.english);
  return [
    `CEFR level ${level}.`,
    weak.length
      ? `Weakest grammar topics: ${weak
          .map((w) => `${w.slug.replaceAll("-", " ")} (${Math.round(w.accuracy * 100)} % right)`)
          .join(", ")}.`
      : "No weak grammar topic known yet.",
    words.length
      ? `Prefer very common words and words the learner knows, for example: ${words.join(", ")}.`
      : "Use only very common words.",
  ].join(" ");
};

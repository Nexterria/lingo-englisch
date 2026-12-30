import { REVIEW_ROUND } from "./word-review";

export type DailyMission = {
  review: { done: number; target: number };
  lesson: { done: boolean; id: number | null; title: string | null };
  use: { done: boolean };
};

/** Review, one lesson, then use it. Nothing due means: that part is done. */
export const planDailyMission = (input: {
  due: number;
  reviews: number;
  lessons: number;
  uses: number;
  nextLesson: { id: number; title: string } | null;
}): DailyMission => ({
  review: {
    done: Math.min(input.reviews, REVIEW_ROUND),
    target: Math.min(input.reviews + input.due, REVIEW_ROUND),
  },
  lesson: {
    done: input.lessons > 0 || !input.nextLesson,
    id: input.nextLesson?.id ?? null,
    title: input.nextLesson?.title ?? null,
  },
  use: { done: input.uses > 0 },
});

export const nextStep = (m: DailyMission): "review" | "lesson" | "use" | null =>
  m.review.done < m.review.target
    ? "review"
    : !m.lesson.done
      ? "lesson"
      : !m.use.done
        ? "use"
        : null;

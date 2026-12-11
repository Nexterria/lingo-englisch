import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";

import { challengeOptions, challenges, words } from "@/db/schema";
import { Quiz } from "@/app/lesson/quiz";
import { getDueReviews, getUserProgress } from "@/db/queries";
import db from "@/db/drizzle";
import { getGlossary, lessonTexts } from "@/lib/glossary";
import { t } from "@/lib/i18n";

type ReviewChallenge = Omit<typeof challenges.$inferSelect, "grammarTopicId"> & {
  grammarTopicId?: number | null;
  completed: boolean;
  reviewId: number;
  challengeOptions: (typeof challengeOptions.$inferSelect)[];
};

const ReviewPage = async () => {
  const [queue, userProgress] = await Promise.all([
    getDueReviews(),
    getUserProgress(),
  ]);
  if (!userProgress) redirect("/courses");

  const wordPool = queue.some((review) => review.word)
    ? await db
        .select()
        .from(words)
        .where(sql`${words.meaningFa} is not null`)
        .limit(200)
    : [];

  const reviewChallenges: ReviewChallenge[] = [];
  queue.forEach((review, reviewIndex) => {
    if (review.challenge) {
      reviewChallenges.push({
        ...review.challenge,
        completed: false,
        reviewId: review.id,
      });
      return;
    }

    const word = review.word;
    if (!word) return;

    const others = wordPool
      .filter(
        (candidate) =>
          candidate.id !== word.id &&
          candidate.meaningFa &&
          candidate.meaningFa !== word.meaningFa
      )
      .slice(reviewIndex, reviewIndex + 3);
    const choices = [
      { word, correct: true },
      ...others.map((other) => ({ word: other, correct: false })),
    ];

    reviewChallenges.push({
      id: -review.id,
      lessonId: 0,
      type: "SELECT",
      question: `${t.review.chooseWord} ${word.meaningFa}`,
      explanation: null,
      part: null,
      source: null,
      originalId: null,
      validationStatus: "unverified",
      validationNotes: null,
      importedAt: new Date(0),
      order: reviewIndex + 1,
      completed: false,
      reviewId: review.id,
      challengeOptions: choices.map(({ word: choice, correct }, index) => ({
        id: -(review.id * 10 + index + 1),
        challengeId: -review.id,
        text: choice.english,
        correct,
        imageSrc: null,
        audioSrc: choice.audioUrl,
        position: -1,
      })),
    });
  });

  if (reviewChallenges.length === 0)
    return (
      <div className="mx-auto max-w-lg px-6 text-center">
        <h1 className="mb-2 text-2xl font-bold text-neutral-800">
          {t.review.title}
        </h1>
        <p className="text-muted-foreground">{t.review.empty}</p>
      </div>
    );

  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">{t.review.title}</h1>
      <p className="sr-only">{t.review.subtitle}</p>
      <Quiz
        glossary={await getGlossary(lessonTexts(reviewChallenges))}
        initialLessonId={0}
        initialLessonChallenges={reviewChallenges}
        initialHearts={userProgress.hearts}
        initialPoints={userProgress.points}
        initialPercentage={0}
        reviewMode
      />
    </div>
  );
};

export default ReviewPage;

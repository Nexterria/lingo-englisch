import { redirect } from "next/navigation";

import { getGrammarPracticeChallenges, getUserProgress } from "@/db/queries";
import { getGlossary, lessonTexts } from "@/lib/glossary";

import { Quiz } from "@/app/lesson/quiz";

type GrammarPracticePageProps = {
  params: Promise<{ slug: string }>;
};

const GrammarPracticePage = async ({ params }: GrammarPracticePageProps) => {
  const { slug } = await params;
  const [practice, userProgress] = await Promise.all([
    getGrammarPracticeChallenges(slug, 8),
    getUserProgress(),
  ]);
  if (!practice || !userProgress) return redirect(`/grammar/${slug}`);
  if (practice.challenges.length === 0) return redirect(`/grammar/${slug}`);

  const total = practice.challenges.length;
  const completed = practice.challenges.filter((challenge) => challenge.completed)
    .length;
  const initialPercentage = total === 0 ? 0 : (completed / total) * 100;
  const glossary = await getGlossary(lessonTexts(practice.challenges));

  return (
    <Quiz
      glossary={glossary}
      initialLessonId={practice.challenges[0]?.lessonId ?? 0}
      initialLessonChallenges={practice.challenges}
      initialHearts={userProgress.hearts}
      initialPoints={userProgress.points}
      initialPercentage={initialPercentage}
      finishHref={`/grammar/${slug}`}
    />
  );
};

export default GrammarPracticePage;

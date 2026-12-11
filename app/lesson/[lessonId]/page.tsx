import { redirect } from "next/navigation";

import { getLesson, getUserProgress } from "@/db/queries";
import { getGlossary, lessonTexts } from "@/lib/glossary";

import { Quiz } from "../quiz";

type LessonIdPageProps = {
  params: Promise<{
    lessonId: string;
  }>;
};

const LessonIdPage = async ({ params }: LessonIdPageProps) => {
  const { lessonId } = await params;

  const [lesson, userProgress] = await Promise.all([
    getLesson(Number(lessonId)),
    getUserProgress(),
  ]);

  if (!lesson || !userProgress) return redirect("/learn");

  const totalChallenges = lesson.challenges.length;
  const completedChallenges = lesson.challenges.filter(
    (challenge) => challenge.completed
  ).length;

  const initialPercentage =
    totalChallenges === 0 ? 0 : (completedChallenges / totalChallenges) * 100;

  const glossary = await getGlossary(lessonTexts(lesson.challenges));

  return (
    <Quiz
      glossary={glossary}
      initialLessonId={lesson.id}
      initialLessonChallenges={lesson.challenges}
      initialHearts={userProgress.hearts}
      initialPoints={userProgress.points}
      initialPercentage={initialPercentage}
    />
  );
};

export default LessonIdPage;

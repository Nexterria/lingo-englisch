import { lessons, unitTips, units } from "@/db/schema";

import { LessonButton } from "./lesson-button";
import { UnitBanner } from "./unit-banner";

type UnitProps = {
  id: number;
  order: number;
  title: string;
  description: string;
  level: string;
  lessons: (typeof lessons.$inferSelect & {
    completed: boolean;
  })[];
  activeLesson:
    | (typeof lessons.$inferSelect & {
        unit: typeof units.$inferSelect;
      })
    | undefined;
  activeLessonPercentage: number;
  tips: (typeof unitTips.$inferSelect)[];
};

export const Unit = ({
  title,
  level,
  description,
  lessons,
  activeLesson,
  activeLessonPercentage,
  tips,
}: UnitProps) => {
  // "Continue" opens the first unfinished lesson of this unit
  const next = lessons.find((l) => !l.completed) ?? lessons[0];
  const done = lessons.filter((l) => l.completed).length;
  const firstOpenIndex = lessons.findIndex((l) => !l.completed);
  const openIndex = firstOpenIndex === -1 ? lessons.length - 1 : firstOpenIndex;

  return (
    <>
      <UnitBanner
        title={title}
        description={description}
        level={level}
        href={next ? `/lesson/${next.id}` : "/lesson"}
        done={done}
        total={lessons.length}
        tips={tips}
      />

      <div className="relative flex flex-col items-center">
        {lessons.map((lesson, i) => (
          <LessonButton
            key={lesson.id}
            id={lesson.id}
            title={lesson.title}
            index={i}
            totalCount={lessons.length - 1}
            current={lesson.id === activeLesson?.id}
            completed={lesson.completed}
            locked={i > openIndex && !lesson.completed}
            percentage={
              lesson.id === activeLesson?.id ? activeLessonPercentage : 0
            }
          />
        ))}
      </div>
    </>
  );
};

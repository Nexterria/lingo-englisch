import { Fragment } from "react";

import Link from "next/link";

import { cardLink } from "@/components/ui/card";
import { lessons, unitTips, units } from "@/db/schema";

import { p } from "@/lib/i18n/practice";
import { checkpointFrom } from "@/lib/practice/unit-test";
import { cn } from "@/lib/utils";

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
  passed: ReadonlySet<string>;
  tips: (typeof unitTips.$inferSelect)[];
};

export const Unit = ({
  id,
  passed,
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
  const half = checkpointFrom(lessons.length);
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
          <Fragment key={lesson.id}>
          <LessonButton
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
          {i + 1 === half && lessons.length > 3 && (
            <TestStop
              href={`/test/${id}?kind=checkpoint`}
              emoji="🚩"
              title={p.tests.checkpoint}
              needed={half}
              done={done}
              passed={passed.has(`checkpoint|${level}|${title}`)}
            />
          )}
          </Fragment>
        ))}
        <TestStop
          href={`/test/${id}?kind=final`}
          emoji="🏆"
          title={p.tests.final}
          needed={lessons.length}
          done={done}
          passed={passed.has(`final|${level}|${title}`)}
        />
      </div>
    </>
  );
};

/** Checkpoint or final test between the lessons of the path. */
const TestStop = ({
  href,
  emoji,
  title,
  needed,
  done,
  passed,
}: {
  href: string;
  emoji: string;
  title: string;
  needed: number;
  done: number;
  passed: boolean;
}) => {
  const open = done >= needed && needed > 0;
  const content = (
    <>
      <span aria-hidden className={cn("text-2xl", !open && "opacity-50 grayscale")}>
        {emoji}
      </span>
      <span>
        <span className="block font-extrabold">{title}</span>
        <span className="block text-sm text-muted-foreground">
          {passed
            ? `✓ ${p.tests.passed}`
            : open
              ? p.practice.check
              : p.tests.locked(needed)}
        </span>
      </span>
    </>
  );
  const shape = "mt-6 flex min-w-60 items-center gap-3 px-5 py-3";
  return open ? (
    <Link
      href={href}
      prefetch={false}
      className={cn(cardLink, shape, passed && "border-lingo-gold bg-lingo-goldSoft")}
    >
      {content}
    </Link>
  ) : (
    <div className={cn(shape, "rounded-2xl border border-dashed border-input")}>
      {content}
    </div>
  );
};

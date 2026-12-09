import Link from "next/link";
import { redirect } from "next/navigation";

import { FeedWrapper } from "@/components/feed-wrapper";
import { GlossaryProvider } from "@/components/gloss";
import { Quests } from "@/components/quests";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { UserProgress } from "@/components/user-progress";
import {
  getCourseProgress,
  getLessonPercentage,
  getLevelSummary,
  getUnits,
  getUserProgress,
} from "@/db/queries";
import { getGlossary } from "@/lib/glossary";
import { formatNumber, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { Header } from "./header";
import { ScrollToCurrent } from "./scroll-to-current";
import { Unit } from "./unit";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

type LearnPageProps = {
  searchParams: Promise<{ level?: string }>;
};

const LearnPage = async ({ searchParams }: LearnPageProps) => {
  const [userProgress, courseProgress, lessonPercentage, levels] =
    await Promise.all([
      getUserProgress(),
      getCourseProgress(),
      getLessonPercentage(),
      getLevelSummary(),
    ]);

  if (!courseProgress || !userProgress || !userProgress.activeCourse)
    redirect("/courses");

  const available = LEVELS.filter((l) => levels.some((s) => s.level === l));
  const requested = (await searchParams).level?.toUpperCase();
  const level =
    (requested && available.includes(requested) && requested) ||
    courseProgress.activeLesson?.unit.level ||
    available[0];

  const units = level ? await getUnits(level) : [];
  const glossary = await getGlossary(
    units.flatMap((u) => u.tips.flatMap((tip) => [tip.bodyFa, tip.exampleEn]))
  );
  const summary = levels.find((s) => s.level === level);

  return (
    <div className="flex flex-row-reverse gap-[48px] px-6">
      <StickyWrapper>
        <UserProgress
          activeCourse={userProgress.activeCourse}
          hearts={userProgress.hearts}
          points={userProgress.points}
        />
        <Quests points={userProgress.points} />
      </StickyWrapper>
      <FeedWrapper>
        <Header title={userProgress.activeCourse.title} />

        {/* Level tabs: every level can be chosen freely */}
        <nav
          aria-label={t.learn.level}
          className="mb-2 flex flex-wrap gap-2"
          dir="ltr"
        >
          {available.map((l) => {
            const s = levels.find((x) => x.level === l)!;
            const finished = s.lessons > 0 && s.done === s.lessons;
            return (
              <Link
                key={l}
                href={`/learn?level=${l}`}
                prefetch={false}
                className={cn(
                  "flex min-w-[64px] flex-col items-center rounded-2xl border-2 border-b-4 px-3 py-1.5 font-bold transition hover:bg-slate-50",
                  l === level
                    ? "border-brand-500 bg-brand-50 text-brand-600"
                    : "border-slate-200 text-slate-500",
                  finished &&
                    l !== level &&
                    "border-emerald-300 text-emerald-600"
                )}
              >
                <span className="text-lg">{l}</span>
                <span className="text-[11px] font-semibold opacity-70">
                  {Math.round((s.done / Math.max(s.lessons, 1)) * 100)}%
                </span>
              </Link>
            );
          })}
        </nav>

        {summary && (
          <p className="mb-6 text-sm text-muted-foreground">
            {t.learn.lessonsDone(
              formatNumber(summary.done),
              formatNumber(summary.lessons)
            )}
          </p>
        )}

        {units.length === 0 && (
          <p className="text-muted-foreground">{t.learn.emptyLevel}</p>
        )}

        <GlossaryProvider glossary={glossary}>
          {units.map((unit) => (
            <div key={unit.id} className="mb-10">
              <Unit
                id={unit.id}
                order={unit.order}
                description={unit.description}
                title={unit.title}
                level={unit.level}
                icon={unit.icon}
                lessons={unit.lessons}
                activeLesson={courseProgress.activeLesson}
                activeLessonPercentage={lessonPercentage}
                tips={unit.tips}
              />
            </div>
          ))}
        </GlossaryProvider>
        <ScrollToCurrent />
      </FeedWrapper>
    </div>
  );
};

export default LearnPage;

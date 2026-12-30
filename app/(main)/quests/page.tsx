import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { FeedWrapper } from "@/components/feed-wrapper";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { Button } from "@/components/ui/button";
import { UserProgress } from "@/components/user-progress";
import { DailyActivityChart } from "@/components/daily-activity-chart";
import { QuestList } from "@/components/quests";
import { getUserProgress } from "@/db/queries";
import { t } from "@/lib/i18n";

const QuestsPage = async () => {
  const userProgress = await getUserProgress();

  if (!userProgress || !userProgress.activeCourse) redirect("/courses");

  return (
    <div className="flex flex-row-reverse gap-[48px] px-6">
      <StickyWrapper>
        <UserProgress
          activeCourse={userProgress.activeCourse}
          hearts={userProgress.hearts}
          points={userProgress.points}
        />
      </StickyWrapper>

      <FeedWrapper>
        <div className="flex w-full flex-col items-center">
          <Image src="/quests.svg" alt="" height={90} width={90} />

          <h1 className="my-6 text-center text-2xl font-extrabold sm:text-3xl">
            {t.quests.title}
          </h1>
          <p className="mb-6 text-center text-lg text-muted-foreground">
            {t.quests.subtitle}
          </p>

          <DailyActivityChart />

          <div className="mt-6 w-full">
            <QuestList />
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="primaryOutline">
              <Link href="/city">🏙️ {t.nav.city}</Link>
            </Button>
            <Button asChild variant="primaryOutline">
              <Link href="/shop">🛍️ {t.nav.shop}</Link>
            </Button>
          </div>
        </div>
      </FeedWrapper>
    </div>
  );
};

export default QuestsPage;

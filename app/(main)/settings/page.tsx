import Link from "next/link";
import { redirect } from "next/navigation";

import { DailyGoalSelector } from "@/components/daily-goal-selector";
import { FeedWrapper } from "@/components/feed-wrapper";
import { ListeningPreference } from "@/components/listening-preference";
import { VoicePicker } from "@/components/voice-picker";
import { getUserProgress } from "@/db/queries";
import { t } from "@/lib/i18n";

const SettingsPage = async () => {
  const progress = await getUserProgress();
  if (!progress) redirect("/courses");

  return (
    <div className="px-6">
      <FeedWrapper>
        <h1 className="mb-6 text-2xl font-bold text-neutral-800">
          {t.settings.title}
        </h1>
        <DailyGoalSelector initialGoal={progress.dailyGoal} />
        <ListeningPreference />
        <VoicePicker />
        <div className="mt-8 flex flex-col gap-2 border-t-2 pt-4 text-sm">
          <Link
            href="/sources"
            className="font-bold text-brand-600 hover:underline"
          >
            {t.nav.sources}
          </Link>
          <Link
            href="/admin"
            className="font-bold text-brand-600 hover:underline"
          >
            {t.nav.admin}
          </Link>
        </div>
      </FeedWrapper>
    </div>
  );
};

export default SettingsPage;

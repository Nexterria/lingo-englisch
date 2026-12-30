import { notFound, redirect } from "next/navigation";

import { getOpenMission } from "@/actions/missions";
import { configuredProviders } from "@/lib/ai/providers";
import { locale } from "@/lib/i18n";
import { missionById } from "@/lib/missions";

import { MissionView } from "./mission-view";

const MissionPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const mission = missionById((await params).id);
  if (!mission) notFound();
  if (configuredProviders().length === 0) redirect("/missions");
  const run = await getOpenMission(mission.id);
  return (
    <MissionView
      key={mission.id}
      initialRun={run}
      mission={{
        id: mission.id,
        emoji: mission.emoji,
        title: mission.title[locale.lang],
        scene: mission.scene[locale.lang],
        goals: mission.goals.map((g) => g[locale.lang]),
        phrases: mission.phrases,
        opening: mission.opening,
      }}
    />
  );
};

export default MissionPage;

import { notFound, redirect } from "next/navigation";

import { getDoneRefs, getLearnerLevel } from "@/db/practice";
import { situationById, situationOpen } from "@/lib/practice/situations";

import { SituationView } from "./situation-view";

const SituationPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const situation = situationById((await params).id);
  if (!situation) notFound();
  const [level, done] = await Promise.all([
    getLearnerLevel(),
    getDoneRefs("situation"),
  ]);
  if (!situationOpen(situation, level, done)) redirect("/situations");
  return <SituationView situation={situation} />;
};

export default SituationPage;

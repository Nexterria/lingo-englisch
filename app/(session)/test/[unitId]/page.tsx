import { notFound, redirect } from "next/navigation";

import { PracticeSession } from "@/components/practice/session";
import { getUnitTest } from "@/db/unit-tests";
import { p } from "@/lib/i18n/practice";

const UnitTestPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ unitId: string }>;
  searchParams: Promise<{ kind?: string }>;
}) => {
  const game = (await searchParams).kind === "final" ? "final" : "checkpoint";
  const unitId = Number((await params).unitId);
  const test = Number.isInteger(unitId) ? await getUnitTest(unitId, game) : null;
  if (!test) notFound();
  const back = `/learn?level=${test.level}`;
  if (test.items.length < 5) redirect(back);
  return (
    <PracticeSession
      items={test.items}
      title={`${game === "final" ? p.tests.final : p.tests.checkpoint} · ${test.title}`}
      backHref={back}
      test={{ game, unitId }}
    />
  );
};

export default UnitTestPage;

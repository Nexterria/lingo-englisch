import { redirect } from "next/navigation";

import { PracticeSession } from "@/components/practice/session";
import { getLearnerLevel } from "@/db/practice";
import { p } from "@/lib/i18n/practice";
import { levelRank, PHRASES } from "@/lib/practice/content";
import { newSeed } from "@/lib/practice/seed";
import { seededRandom, shuffle } from "@/lib/vocab-quiz";

/** Phrases up to one level above the learner's. */
const PhrasePractice = async ({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) => {
  const wanted = (await searchParams).kind;
  const kind = (Object.keys(PHRASES) as (keyof typeof PHRASES)[]).find(
    (k) => k === wanted
  );
  if (!kind) redirect("/notebook");
  const rank = levelRank(await getLearnerLevel()) + 1;
  const all = PHRASES[kind];
  const near = all.filter((x) => levelRank(x.level) <= rank);
  const random = seededRandom(newSeed());
  const list = shuffle(near.length >= 5 ? near : all.slice(0, 8), random).slice(0, 8);
  return (
    <PracticeSession
      items={list.map((phrase) => ({
        id: phrase.en,
        type: "choice",
        question: phrase.fa,
        options: shuffle(
          [
            phrase.en,
            ...shuffle(all.filter((x) => x !== phrase), random)
              .slice(0, 2)
              .map((x) => x.en),
          ],
          random
        ),
        answer: phrase.en,
        sentence: phrase.example,
        meta: { skill: "vocabulary", kind, ref: phrase.en, term: phrase.en },
      }))}
      title={p.notebook.tabs[kind]}
      backHref={`/notebook?tab=${kind}`}
    />
  );
};

export default PhrasePractice;

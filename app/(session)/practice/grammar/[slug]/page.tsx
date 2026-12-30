import { notFound } from "next/navigation";

import { PracticeSession } from "@/components/practice/session";
import { getGrammarTree, getKeptAiExercises } from "@/db/practice";
import { locale } from "@/lib/i18n";
import { gapItem, grammarItems } from "@/lib/practice/content";
import { newSeed } from "@/lib/practice/seed";
import { seededRandom } from "@/lib/vocab-quiz";

const TopicPractice = async ({
  params,
}: {
  params: Promise<{ slug: string }>;
}) => {
  const { slug } = await params;
  const [tree, own] = await Promise.all([
    getGrammarTree(),
    getKeptAiExercises(slug),
  ]);
  const topic = tree.find((node) => node.slug === slug);
  const seed = newSeed();
  const random = seededRandom(seed);
  const items = [
    ...grammarItems(slug, seed),
    ...own.map((e) =>
      gapItem(
        slug,
        {
          sentence: e.sentence,
          options: [e.answer, ...e.options.filter((o) => o !== e.answer)],
          whyFa: e.explanation,
        },
        `ai-${e.id}`,
        random
      )
    ),
  ];
  if (!topic || items.length === 0) notFound();
  return (
    <PracticeSession
      items={items}
      title={
        locale.lang === "fa" ? topic.titleFa : (topic.titleDe ?? topic.titleFa)
      }
      backHref="/practice/grammar"
    />
  );
};

export default TopicPractice;

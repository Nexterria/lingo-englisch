import { NeedLesson } from "@/components/practice/need-lesson";
import { PracticeSession } from "@/components/practice/session";
import { getKnownSentences } from "@/db/practice";
import { p } from "@/lib/i18n/practice";
import { newSeed } from "@/lib/practice/seed";
import { seededRandom, shuffle } from "@/lib/vocab-quiz";

const SentenceDuel = async () => {
  const sentences = (await getKnownSentences()).slice(0, 30);
  if (sentences.length === 0) return <NeedLesson />;
  const random = seededRandom(newSeed());
  return (
    <PracticeSession
      items={sentences.map((s) => ({
        id: s.id,
        type: "order",
        hint: s.fa,
        parts: s.parts,
        tiles: shuffle(s.parts, random),
        meta: { skill: "grammar", kind: "builder", ref: s.en, active: true },
      }))}
      title={p.grammar.builder}
      backHref="/practice/grammar"
      seconds={90}
      test={{ game: "builder", unitId: null }}
    />
  );
};

export default SentenceDuel;

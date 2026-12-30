import { PracticeSession } from "@/components/practice/session";
import { getGrammarTree } from "@/db/practice";
import { p } from "@/lib/i18n/practice";
import { errorItem, GRAMMAR } from "@/lib/practice/content";
import { newSeed } from "@/lib/practice/seed";
import { seededRandom, shuffle } from "@/lib/vocab-quiz";

/** Mistakes of all topics that are not locked. */
const ErrorHunt = async () => {
  const open = (await getGrammarTree()).filter((n) => n.state !== "locked");
  const items = open.flatMap(
    ({ slug }) => GRAMMAR[slug]?.errors.map((e, i) => errorItem(slug, e, i)) ?? []
  );
  return (
    <PracticeSession
      items={shuffle(items, seededRandom(newSeed())).slice(0, 8)}
      title={p.grammar.errors}
      backHref="/practice/grammar"
    />
  );
};

export default ErrorHunt;

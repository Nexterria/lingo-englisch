import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getWeakTopics } from "@/db/practice";
import { locale } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";

/** The weakest grammar topic of the real answers; nothing without one. */
export const WeakTopicCard = async () => {
  const [weak] = await getWeakTopics();
  if (!weak) return null;
  return (
    <Card as="section" className="mb-8 flex flex-wrap items-center justify-between gap-4 border-lingo-gold bg-lingo-goldSoft">
      <div className="min-w-0">
        <h2 className="font-extrabold">{p.dash.recommended}</h2>
        <p>
          {p.dash.recommendedText(
            locale.lang === "fa" ? weak.titleFa : (weak.titleDe ?? weak.titleFa),
            Math.round(weak.accuracy * 100)
          )}
        </p>
      </div>
      <Button asChild>
        <Link href={`/practice/grammar/${weak.slug}`}>{p.dash.practise}</Link>
      </Button>
    </Card>
  );
};

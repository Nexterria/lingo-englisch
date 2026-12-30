import { Badge } from "@/components/ui/badge";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Section, TileLink } from "@/components/ui/tile-link";
import { getDoneRefs, getLearnerLevel } from "@/db/practice";
import { locale } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { SITUATIONS, situationOpen } from "@/lib/practice/situations";

export const metadata = { title: p.situations.title };

const SituationsPage = async () => {
  const [level, done] = await Promise.all([
    getLearnerLevel(),
    getDoneRefs("situation"),
  ]);
  return (
    <Page>
      <PageHeader title={p.situations.title} subtitle={p.situations.subtitle} />
      {[...new Set(SITUATIONS.map((s) => s.level))].map((l) => (
        <Section key={l} title={<bdi>{l}</bdi>}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SITUATIONS.filter((s) => s.level === l).map((s) => (
              <li key={s.id}>
                {situationOpen(s, level, done) ? (
                  <TileLink
                    href={`/situations/${s.id}`}
                    emoji={s.emoji}
                    title={s.title[locale.lang]}
                    text={s.intro[locale.lang]}
                    badge={
                      done.has(s.id) && (
                        <Badge tone="success">✓ {p.situations.done}</Badge>
                      )
                    }
                  />
                ) : (
                  <div className="flex h-full items-start gap-4 rounded-2xl border border-dashed border-input p-5">
                    <span aria-hidden className="text-3xl leading-none">
                      🔒
                    </span>
                    <span>
                      <span className="font-extrabold">{s.title[locale.lang]}</span>
                      <span className="block text-sm text-muted-foreground">
                        {p.situations.locked}
                      </span>
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <Section title={p.situations.ai}>
        <TileLink
          href="/missions"
          emoji="🤖"
          title={p.situations.ai}
          text={p.situations.aiText}
        />
      </Section>
      <p className="text-sm text-muted-foreground">{p.unverified}</p>
    </Page>
  );
};

export default SituationsPage;

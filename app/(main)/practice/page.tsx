import { SkillTiles } from "@/components/practice/skill-tiles";
import { WeakTopicCard } from "@/components/practice/weak-topic-card";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Section, TileLink } from "@/components/ui/tile-link";
import { t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";

export const metadata = { title: p.practice.title };

const PracticePage = () => (
  <Page>
    <PageHeader title={p.practice.title} subtitle={p.practice.subtitle} />
    <WeakTopicCard />
    <SkillTiles />
    <p className="mb-10 mt-3 text-sm text-muted-foreground">
      {p.practice.accuracyNote}
    </p>
    <Section title={p.practice.words}>
      <ul className="grid gap-4 sm:grid-cols-2">
        <li>
          <TileLink href="/vocab" emoji="🃏" title={p.practice.vocab} />
        </li>
        <li>
          <TileLink href="/notebook?tab=phrasal" emoji="🧷" title={p.notebook.tabs.phrasal} />
        </li>
        <li>
          <TileLink href="/games" emoji="🎮" title={t.nav.games} />
        </li>
        <li>
          <TileLink href="/practice/tutor" emoji="🤖" title={p.practice.tutor} />
        </li>
      </ul>
    </Section>
  </Page>
);

export default PracticePage;

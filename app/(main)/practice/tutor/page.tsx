import { EmptyState } from "@/components/ui/empty-state";
import { Page, PageHeader } from "@/components/ui/page-header";
import { TileLink } from "@/components/ui/tile-link";
import { getGrammarTree, getWeakTopics } from "@/db/practice";
import { configuredProviders } from "@/lib/ai/providers";
import { locale, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";

import { TutorView } from "./tutor-view";

export const metadata = { title: p.tutor.title };

const TutorPage = async () => {
  const [tree, weak] = await Promise.all([getGrammarTree(), getWeakTopics()]);
  const topics = [
    ...weak,
    ...tree.filter((node) => !weak.some((w) => w.slug === node.slug)),
  ].map((node) => ({
    slug: node.slug,
    title: `${node.level} · ${locale.lang === "fa" ? node.titleFa : (node.titleDe ?? node.titleFa)}`,
  }));
  return (
    <Page>
      <PageHeader
        title={p.tutor.title}
        subtitle={p.tutor.text}
        back={{ href: "/practice", label: p.practice.title }}
      />
      {configuredProviders().length === 0 ? (
        <EmptyState emoji="🤖" text={p.tutor.none} />
      ) : (
        <TutorView topics={topics} />
      )}
      <ul className="mt-10 grid gap-4 sm:grid-cols-3">
        <li>
          <TileLink href="/chat?mode=tutor" emoji="🧑‍🏫" title={t.chat.modes.tutor} />
        </li>
        <li>
          <TileLink href="/chat?mode=writing" emoji="✍️" title={t.chat.modes.writing} />
        </li>
        <li>
          <TileLink href="/chat?mode=speaking" emoji="🗣️" title={t.chat.modes.speaking} />
        </li>
      </ul>
    </Page>
  );
};

export default TutorPage;

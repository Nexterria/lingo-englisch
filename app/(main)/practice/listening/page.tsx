import { Badge } from "@/components/ui/badge";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Section, TileLink } from "@/components/ui/tile-link";
import { getDoneRefs } from "@/db/practice";
import { p } from "@/lib/i18n/practice";
import { DIALOGS } from "@/lib/practice/content";

export const metadata = { title: p.listening.title };

const ListeningPage = async () => {
  const done = await getDoneRefs("dialog");
  return (
    <Page>
      <PageHeader
        title={p.listening.title}
        subtitle={p.listening.subtitle}
        back={{ href: "/practice", label: p.practice.title }}
      />
      <Section title={p.listening.dictation}>
        <TileLink
          href="/practice/listening/dictation"
          emoji="✏️"
          title={p.listening.dictation}
          text={p.listening.dictationText}
        />
      </Section>
      <Section title={p.listening.dialogs} note={p.unverified}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {DIALOGS.map((dialog) => (
            <li key={dialog.id}>
              <TileLink
                href={`/practice/listening/${dialog.id}`}
                emoji={dialog.emoji}
                title={<bdi lang="en">{dialog.title}</bdi>}
                badge={
                  <span className="flex gap-1">
                    {done.has(dialog.id) && <Badge tone="success">✓</Badge>}
                    <Badge>{dialog.level}</Badge>
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
};

export default ListeningPage;

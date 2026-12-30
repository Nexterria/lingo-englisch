import { Badge } from "@/components/ui/badge";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Section, TileLink } from "@/components/ui/tile-link";
import { getDoneRefs, getKnownWords, getLearnerLevel, newWordsIn } from "@/db/practice";
import { p } from "@/lib/i18n/practice";
import { dailyText, READING, type ReadingText } from "@/lib/practice/content";
import { serverDateKey } from "@/lib/practice/seed";

export const metadata = { title: p.reading.title };

const ReadingPage = async () => {
  const [level, known, done] = await Promise.all([
    getLearnerLevel(),
    getKnownWords(),
    getDoneRefs("reading"),
  ]);
  const daily = dailyText(level, serverDateKey());
  const tile = (text: ReadingText) => (
    <TileLink
      href={`/practice/reading/${text.id}`}
      emoji={text.emoji}
      title={<bdi lang="en">{text.title}</bdi>}
      text={p.reading.newWords(newWordsIn(text.text, known).length)}
      badge={
        <span className="flex gap-1">
          {done.has(text.id) && <Badge tone="success">✓ {p.reading.read}</Badge>}
          <Badge>{text.level}</Badge>
        </span>
      }
    />
  );
  return (
    <Page>
      <PageHeader
        title={p.reading.title}
        subtitle={p.reading.subtitle}
        back={{ href: "/practice", label: p.practice.title }}
      />
      <Section title={p.reading.daily}>{tile(daily)}</Section>
      <Section title={p.reading.all} note={p.unverified}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {READING.map((text) => (
            <li key={text.id}>{tile(text)}</li>
          ))}
        </ul>
      </Section>
    </Page>
  );
};

export default ReadingPage;

import { SpeakingInfo } from "@/components/practice/speaking-info";
import { Page, PageHeader } from "@/components/ui/page-header";
import { TileLink } from "@/components/ui/tile-link";
import { p } from "@/lib/i18n/practice";

export const metadata = { title: p.speaking.title };

const SpeakingPage = () => (
  <Page>
    <PageHeader
      title={p.speaking.title}
      subtitle={p.speaking.subtitle}
      back={{ href: "/practice", label: p.practice.title }}
    />
    <ul className="grid gap-4 sm:grid-cols-2">
      <li>
        <TileLink
          href="/practice/speaking/start"
          emoji="🗣️"
          title={p.speaking.start}
          text={p.speaking.startText}
        />
      </li>
      <li>
        <TileLink
          href="/situations"
          emoji="🎭"
          title={p.situations.title}
          text={p.situations.subtitle}
        />
      </li>
    </ul>
    <SpeakingInfo />
  </Page>
);

export default SpeakingPage;

import Link from "next/link";

import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Section, TileLink } from "@/components/ui/tile-link";
import { getGrammarTree, type GrammarNode } from "@/db/practice";
import { CEFR_LEVELS } from "@/lib/grammar-content";
import { locale } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import type { TopicState } from "@/lib/practice/progress";
import { cn } from "@/lib/utils";

export const metadata = { title: p.grammar.tree };

const LOOK: Record<TopicState, { emoji: string; tone: Tone; ring: string }> = {
  locked: { emoji: "🔒", tone: "neutral", ring: "border-border bg-muted" },
  open: { emoji: "🌱", tone: "info", ring: "border-lingo-info bg-lingo-infoSoft" },
  practised: { emoji: "🌿", tone: "gold", ring: "border-lingo-gold bg-lingo-goldSoft" },
  safe: { emoji: "🌳", tone: "success", ring: "border-lingo-success bg-lingo-successSoft" },
};

const GrammarTreePage = async () => {
  const tree = await getGrammarTree();
  const titleOf = (node: GrammarNode) =>
    locale.lang === "fa" ? node.titleFa : (node.titleDe ?? node.titleFa);
  return (
    <Page>
      <PageHeader
        title={p.grammar.tree}
        subtitle={p.grammar.subtitle}
        back={{ href: "/practice", label: p.practice.title }}
      />
      <ul className="mb-10 grid gap-4 sm:grid-cols-2">
        <li>
          <TileLink
            href="/practice/grammar/errors"
            emoji="🔎"
            title={p.grammar.errors}
            text={p.grammar.errorsText}
          />
        </li>
        <li>
          <TileLink
            href="/practice/grammar/builder"
            emoji="⏱️"
            title={p.grammar.builder}
            text={p.grammar.builderText}
          />
        </li>
      </ul>
      <p className="mb-6 text-sm text-muted-foreground">
        {p.grammar.safeNote} {p.unverified}
      </p>
      {CEFR_LEVELS.map((level) => {
        const nodes = tree.filter((node) => node.level === level);
        if (nodes.length === 0) return null;
        return (
          <Section key={level} title={<bdi>{level}</bdi>}>
            {/* one trunk per level, the topics grow from it */}
            <ol className="ms-5 space-y-4 border-s-2 border-border ps-8">
              {nodes.map((node) => {
                const look = LOOK[node.state];
                return (
                  <li key={node.slug} className="relative">
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -start-[3.35rem] top-4 flex h-10 w-10 items-center justify-center rounded-full border-2 text-lg",
                        look.ring
                      )}
                    >
                      {look.emoji}
                    </span>
                    <Card className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 basis-56">
                        <Link
                          href={`/grammar/${node.slug}`}
                          className="font-extrabold hover:underline"
                        >
                          {titleOf(node)}
                        </Link>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                          <Badge tone={look.tone}>{p.grammar.states[node.state]}</Badge>
                          {node.accuracy !== null &&
                            p.practice.accuracy(node.accuracy, node.answers)}
                        </p>
                        {node.state === "locked" && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {p.grammar.first}{" "}
                            {node.missing
                              .map((slug) => tree.find((x) => x.slug === slug))
                              .map((x) => (x ? titleOf(x) : ""))
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                      {node.state !== "locked" && (
                        <Button asChild size="sm">
                          <Link href={`/practice/grammar/${node.slug}`}>
                            {p.practice.title}
                          </Link>
                        </Button>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ol>
          </Section>
        );
      })}
    </Page>
  );
};

export default GrammarTreePage;

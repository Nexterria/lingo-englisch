import Link from "next/link";
import { notFound } from "next/navigation";

import { GlossaryProvider, GlossText } from "@/components/gloss";
import { ListenButtons } from "@/components/practice/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Page, PageHeader } from "@/components/ui/page-header";
import { getGlossary } from "@/lib/glossary";
import { p } from "@/lib/i18n/practice";
import { isLongText, READING } from "@/lib/practice/content";

const ReadingTextPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  const text = READING.find((r) => r.id === id);
  if (!text) notFound();
  const paragraphs = isLongText(text) ? text.text : [text.text.join(" ")];
  return (
    <Page>
      <PageHeader
        title={
          <bdi lang="en">
            {text.emoji} {text.title}
          </bdi>
        }
        subtitle={p.reading.subtitle}
        back={{ href: "/practice/reading", label: p.reading.title }}
        aside={<Badge>{text.level}</Badge>}
      />
      <Card as="article" className="mb-4 sm:p-8">
        <GlossaryProvider glossary={await getGlossary(text.text)} notable>
          <div dir="ltr" lang="en" className="max-w-prose space-y-5 text-lg leading-[2.1] sm:text-xl sm:leading-[2.1]">
            {paragraphs.map((paragraph, i) => (
              <p key={i}>
                <GlossText text={paragraph} base="ltr" />
              </p>
            ))}
          </div>
        </GlossaryProvider>
      </Card>
      <p className="mb-6 text-sm text-muted-foreground">{p.unverified}</p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ListenButtons text={text.text.join(" ")} />
        <Button asChild size="lg" variant="primary">
          <Link href={`/practice/reading/${text.id}/questions`}>
            {p.reading.questions}
          </Link>
        </Button>
      </div>
    </Page>
  );
};

export default ReadingTextPage;

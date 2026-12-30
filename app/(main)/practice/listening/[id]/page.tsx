import Link from "next/link";
import { notFound } from "next/navigation";

import { DialogPlayer } from "@/components/practice/dialog-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Page, PageHeader } from "@/components/ui/page-header";
import { p } from "@/lib/i18n/practice";
import { DIALOGS } from "@/lib/practice/content";

const DialogPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const dialog = DIALOGS.find((d) => d.id === id);
  if (!dialog) notFound();
  return (
    <Page>
      <PageHeader
        title={
          <bdi lang="en">
            {dialog.emoji} {dialog.title}
          </bdi>
        }
        subtitle={p.listening.first}
        back={{ href: "/practice/listening", label: p.listening.title }}
        aside={<Badge>{dialog.level}</Badge>}
      />
      <Card className="mb-6">
        <DialogPlayer lines={dialog.lines} />
      </Card>
      <Button asChild size="lg" variant="primary">
        <Link href={`/practice/listening/${dialog.id}/questions`}>
          {p.reading.questions}
        </Link>
      </Button>
    </Page>
  );
};

export default DialogPage;

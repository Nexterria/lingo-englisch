import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Page } from "@/components/ui/page-header";
import { p } from "@/lib/i18n/practice";

/** Practice sentences come from finished lessons; there are none yet. */
export const NeedLesson = () => (
  <Page>
    <div className="pt-16">
      <EmptyState
        emoji="🌱"
        text={p.practice.needLesson}
        action={
          <Button asChild variant="primary">
            <Link href="/learn">{p.practice.toLessons}</Link>
          </Button>
        }
      />
    </div>
  </Page>
);

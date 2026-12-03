import { NotebookText } from "lucide-react";
import Link from "next/link";

import { MixedText } from "@/components/mixed-text";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

type UnitBannerProps = {
  title: string;
  description: string;
  level: string;
};

export const UnitBanner = ({ title, description, level }: UnitBannerProps) => {
  return (
    <div className="flex w-full items-center justify-between rounded-xl bg-brand-500 p-5 text-white">
      <div className="space-y-2.5">
        <div className="flex items-center gap-x-3">
          <span
            className="rounded-lg bg-white/20 px-2 py-0.5 text-sm font-bold"
            title={t.learn.level}
            dir="ltr"
          >
            {level}
          </span>
          <h3 className="text-2xl font-bold">
            <MixedText text={title} />
          </h3>
        </div>
        <p className="text-lg">
          <MixedText text={description} />
        </p>
      </div>

      <Link href="/lesson" prefetch>
        <Button
          size="lg"
          variant="secondary"
          className="hidden border-2 border-b-4 active:border-b-2 xl:flex"
        >
          <NotebookText className="me-2" />
          {t.learn.continue}
        </Button>
      </Link>
    </div>
  );
};

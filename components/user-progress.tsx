import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { courses } from "@/db/schema";
import { formatNumber, t } from "@/lib/i18n";

type UserProgressProps = {
  activeCourse: typeof courses.$inferSelect;
  hearts: number;
  points: number;
};

export const UserProgress = ({
  activeCourse,
  hearts,
  points,
}: UserProgressProps) => {
  return (
    <div className="flex w-full items-center justify-between gap-x-2">
      <Link href="/courses" prefetch>
        <Button variant="ghost">
          <Image
            src={activeCourse.imageSrc}
            alt={activeCourse.title}
            className="rounded-md border"
            width={32}
            height={32}
          />
        </Button>
      </Link>

      <Link href="/shop" prefetch>
        <Button variant="ghost" className="text-lingo-gold">
          <Image
            src="/points.svg"
            height={28}
            width={28}
            alt={t.progress.points}
            className="me-2"
          />
          {formatNumber(points)}
        </Button>
      </Link>

      <Link href="/shop" prefetch>
        <Button variant="ghost" className="text-lingo-danger">
          <Image
            src="/heart.svg"
            height={22}
            width={22}
            alt={t.progress.hearts}
            className="me-2"
          />
          {formatNumber(hearts)}
        </Button>
      </Link>
    </div>
  );
};

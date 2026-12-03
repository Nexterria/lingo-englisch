"use client";

import { useTransition } from "react";

import Image from "next/image";
import { toast } from "sonner";

import { refillHearts } from "@/actions/user-progress";
import { Button } from "@/components/ui/button";
import { MAX_HEARTS, POINTS_TO_REFILL } from "@/constants";
import { formatNumber, t } from "@/lib/i18n";

type ItemsProps = {
  hearts: number;
  points: number;
};

export const Items = ({ hearts, points }: ItemsProps) => {
  const [pending, startTransition] = useTransition();

  const disabled =
    pending || hearts === MAX_HEARTS || points < POINTS_TO_REFILL;

  const onRefillHearts = () => {
    if (disabled) return;

    startTransition(() => {
      refillHearts().catch(() => toast.error(t.errors.generic));
    });
  };

  return (
    <ul className="w-full">
      <li className="flex w-full items-center gap-x-4 border-t-2 p-4">
        <Image src="/heart.svg" alt="" height={60} width={60} />

        <div className="flex-1">
          <p className="text-base font-bold text-neutral-700 lg:text-xl">
            {t.shop.refillHearts}
          </p>
        </div>

        <Button
          onClick={onRefillHearts}
          disabled={disabled}
          aria-disabled={disabled}
        >
          {hearts === MAX_HEARTS ? (
            t.shop.full
          ) : (
            <div className="flex items-center gap-x-1">
              <Image src="/points.svg" alt="" height={20} width={20} />

              <p>{formatNumber(POINTS_TO_REFILL)}</p>
            </div>
          )}
        </Button>
      </li>
    </ul>
  );
};

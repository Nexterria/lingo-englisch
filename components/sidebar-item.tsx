"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";

type SidebarItemProps = {
  label: string;
  href: string;
  badge?: number;
} & ({ iconSrc: string; emoji?: never } | { emoji: string; iconSrc?: never });

export const SidebarItem = ({
  label,
  iconSrc,
  emoji,
  href,
  badge,
}: SidebarItemProps) => {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Button
      variant={isActive ? "sidebarOutline" : "sidebar"}
      className="h-[52px] justify-start normal-case"
      asChild
    >
      <Link href={href} prefetch>
        {emoji ? (
          <span className="me-5 w-8 text-center text-2xl" aria-hidden>
            {emoji}
          </span>
        ) : (
          <Image
            src={iconSrc!}
            alt={label}
            className="me-5"
            height={32}
            width={32}
          />
        )}
        <span className="flex-1">{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="ms-2 min-w-6 rounded-full bg-brand-100 px-1.5 text-center text-xs text-brand-700">
            {badge}
          </span>
        )}
      </Link>
    </Button>
  );
};

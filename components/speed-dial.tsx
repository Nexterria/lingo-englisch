"use client";

import { useEffect, useState } from "react";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type DialItem = { href: string; label: string; emoji: string; badge?: number };

const RADIUS = 160; // ring of the round buttons
const LABEL_RADIUS = 192; // names sit just outside their button
const SPREAD = (80 / 180) * Math.PI; // from -80° (top) to +80° (bottom)

/**
 * Round quick menu at the left edge: a tap opens all menu entries as a half
 * circle (like a speed dial). The sidebar and the phone menu stay as they
 * are; this is an extra way in.
 */
export const SpeedDial = ({ reviewCount = 0 }: { reviewCount?: number }) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const items: DialItem[] = [
    { href: "/learn", label: t.nav.learn, emoji: "🏠" },
    { href: "/grammar", label: t.nav.grammar, emoji: "📘" },
    { href: "/vocab", label: t.nav.vocab, emoji: "🃏" },
    { href: "/review", label: t.nav.review, emoji: "🔁", badge: reviewCount },
    { href: "/words", label: t.nav.words, emoji: "📖" },
    { href: "/chat", label: t.nav.chat, emoji: "💬" },
    { href: "/quests", label: t.nav.quests, emoji: "🎯" },
    { href: "/shop", label: t.nav.shop, emoji: "🛍️" },
    { href: "/settings", label: t.nav.settings, emoji: "⚙️" },
  ];

  // close after a page change and with Escape
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const step = (2 * SPREAD) / (items.length - 1);

  return (
    <>
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-[60] bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <nav
        data-speed-dial
        aria-label={t.nav.menu}
        className="fixed left-0 top-1/2 z-[61]"
      >
        <ul className="absolute left-[34px] top-0">
          {items.map((item, i) => {
            // a half circle opening to the right, top to bottom
            const angle = -SPREAD + i * step;
            const x = Math.cos(angle) * RADIUS;
            const y = Math.sin(angle) * RADIUS;
            const lx = Math.cos(angle) * LABEL_RADIUS;
            const ly = Math.sin(angle) * LABEL_RADIUS;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const delay = `${(open ? i : items.length - 1 - i) * 28}ms`;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch
                  tabIndex={open ? 0 : -1}
                  aria-hidden={!open}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  style={{
                    transform: open
                      ? `translate(${x}px, ${y}px) scale(1)`
                      : "translate(0, 0) scale(0.3)",
                    transitionDelay: delay,
                  }}
                  className={cn(
                    "group absolute -left-6 -top-6 flex h-12 w-12 items-center justify-center rounded-full border-2 border-b-4 bg-white text-2xl shadow-lg transition-all duration-300 ease-spring hover:scale-110 dark:bg-card",
                    "motion-reduce:transition-none",
                    active
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-500/20"
                      : "border-slate-200 dark:border-border",
                    open ? "opacity-100" : "pointer-events-none opacity-0"
                  )}
                >
                  <span aria-hidden>{item.emoji}</span>
                  <span className="sr-only">{item.label}</span>
                  {!!item.badge && (
                    <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-lingo-danger px-1 text-center text-[11px] font-bold leading-5 text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
                <span
                  aria-hidden
                  style={{
                    // the name's inner edge touches the point beside its button
                    transform: `translate(calc(${lx}px + ${(Math.cos(angle) - 1) * 50}%), calc(${ly}px + ${(Math.sin(angle) - 1) * 50}%))`,
                    transitionDelay: delay,
                  }}
                  className={cn(
                    "pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-slate-700 shadow transition-opacity duration-300 dark:bg-card dark:text-card-foreground",
                    open ? "opacity-100" : "opacity-0"
                  )}
                >
                  {item.label}
                </span>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          aria-expanded={open}
          aria-label={t.nav.menu}
          onClick={() => setOpen((value) => !value)}
          className={cn(
            "relative ml-1.5 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border-2 border-b-4 border-brand-200 bg-brand-50 text-2xl font-black text-brand-700 shadow-lg transition-all duration-300 ease-spring hover:scale-105 active:translate-y-[calc(-50%+1px)] dark:border-brand-500 dark:bg-card dark:text-brand-200",
            open && "rotate-[360deg] border-brand-500"
          )}
        >
          {/* the Lingo logo; a cross while the menu is open */}
          <span
            aria-hidden
            className={cn(
              "absolute transition-all duration-300",
              open ? "scale-0 opacity-0" : "scale-100"
            )}
          >
            L
          </span>
          <X
            aria-hidden
            className={cn(
              "absolute h-6 w-6 transition-all duration-300",
              open ? "scale-100" : "scale-0 opacity-0"
            )}
          />
        </button>
      </nav>
    </>
  );
};

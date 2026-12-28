"use client";

import { useEffect, useRef, useState } from "react";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type DialItem = { href: string; label: string; emoji: string; badge?: number };

const RADIUS = 160; // ring of the round buttons
const LABEL_RADIUS = 192; // names sit just outside their button
const SPREAD = (80 / 180) * Math.PI; // ±80° around the opening direction
const BUTTON = 56;
const EDGE = 34; // centre of the button when it sits at a side
const HEADER = 50;
const FAN = 232; // how far the half circle reaches, names included
const STORAGE_KEY = "lingo-dial-position";

type Point = { x: number; y: number };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** keep the button fully on the screen, below the top bar */
const keepOnScreen = ({ x, y }: Point): Point => ({
  x: clamp(x, BUTTON / 2 + 4, window.innerWidth - BUTTON / 2 - 4),
  y: clamp(y, HEADER + BUTTON / 2 + 4, window.innerHeight - BUTTON / 2 - 4),
});

/** where the menu opens: at the nearer side, high enough for the fan */
const openPlace = ({ x, y }: Point) => {
  const left = x < window.innerWidth / 2;
  const min = HEADER + FAN;
  const max = window.innerHeight - FAN;
  return {
    point: {
      x: left ? EDGE : window.innerWidth - EDGE,
      y: min <= max ? clamp(y, min, max) : (window.innerHeight + HEADER) / 2,
    },
    direction: left ? 0 : Math.PI,
  };
};

/**
 * Round quick menu: a tap on the 📚 button opens all menu entries as a half
 * circle (like a speed dial). The button can be dragged anywhere, so it never
 * hides text; its place is remembered on this device.
 */
export const SpeedDial = ({ reviewCount = 0 }: { reviewCount?: number }) => {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ start: Point; offset: Point; moved: boolean } | null>(
    null
  );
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

  // the remembered place (stored relative to the screen size)
  useEffect(() => {
    const fallback = { x: EDGE, y: (window.innerHeight + HEADER) / 2 };
    let saved: Point | null = null;
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if (raw && typeof raw.x === "number" && typeof raw.y === "number")
        saved = {
          x: raw.x * window.innerWidth,
          y: raw.y * window.innerHeight,
        };
    } catch {
      saved = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlace(keepOnScreen(saved ?? fallback));
    const onResize = () => setPlace((p) => (p ? keepOnScreen(p) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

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

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!place || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      start: { x: event.clientX, y: event.clientY },
      offset: { x: place.x - event.clientX, y: place.y - event.clientY },
      moved: false,
    };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const distance = Math.hypot(
      event.clientX - d.start.x,
      event.clientY - d.start.y
    );
    if (!d.moved && distance < 6) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      setOpen(false);
    }
    setPlace(
      keepOnScreen({
        x: event.clientX + d.offset.x,
        y: event.clientY + d.offset.y,
      })
    );
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      setOpen((value) => !value);
      return;
    }
    setDragging(false);
    setPlace((p) => {
      if (p)
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            x: p.x / window.innerWidth,
            y: p.y / window.innerHeight,
          })
        );
      return p;
    });
  };

  // open: the menu moves to the nearer side so the whole half circle fits
  const opened = open && place ? openPlace(place) : null;
  const center = opened?.point ?? place;
  const direction = opened?.direction ?? 0;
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
        style={
          center
            ? { transform: `translate(${center.x}px, ${center.y}px)` }
            : { transform: `translate(${EDGE}px, 50vh)` }
        }
        className={cn(
          "fixed left-0 top-0 z-[61]",
          !dragging && "transition-transform duration-300 ease-out"
        )}
      >
        <ul className="absolute left-0 top-0">
          {items.map((item, i) => {
            // a half circle towards the middle of the screen
            // (first entry at the top on both sides)
            const angle =
              direction === 0
                ? -SPREAD + i * step
                : Math.PI + SPREAD - i * step;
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
          title={t.nav.dragHint}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setOpen((value) => !value);
            }
          }}
          className={cn(
            "absolute left-0 top-0 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 touch-none select-none items-center justify-center rounded-full border-2 border-b-4 border-brand-200 bg-brand-50 text-[28px] shadow-lg transition-[transform,box-shadow,border-color] duration-300 ease-spring dark:border-brand-500 dark:bg-card",
            dragging
              ? "scale-110 cursor-grabbing shadow-2xl"
              : "cursor-grab hover:scale-105",
            open && "rotate-[360deg] border-brand-500"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute transition-all duration-300",
              open ? "scale-0 opacity-0" : "scale-100"
            )}
          >
            📚
          </span>
          <X
            aria-hidden
            className={cn(
              "absolute h-6 w-6 text-brand-700 transition-all duration-300 dark:text-brand-200",
              open ? "scale-100" : "scale-0 opacity-0"
            )}
          />
        </button>
      </nav>
    </>
  );
};

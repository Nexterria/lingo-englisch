"use client";

import { useEffect, useState } from "react";

import { toast } from "sonner";

import { getDailyActivity } from "@/actions/daily-activity";
import { formatNumber, t } from "@/lib/i18n";
import { localDateKey } from "@/lib/daily-date";

type ActivityData = Awaited<ReturnType<typeof getDailyActivity>>;

// Drawn at roughly the size it is shown, so the labels stay readable.
const WIDTH = 360;
const HEIGHT = 180;
const LEFT = 34;
const RIGHT = 4;
const TOP = 10;
const BOTTOM = 26;

// "2026-12-07" → "7.12."
const shortDate = (date: string) =>
  `${Number(date.slice(8, 10))}.${Number(date.slice(5, 7))}.`;

export const DailyActivityChart = () => {
  const [data, setData] = useState<ActivityData>([]);

  useEffect(() => {
    getDailyActivity(localDateKey())
      .then(setData)
      .catch(() => {
        setData([]);
        toast.error(t.errors.generic);
      });
  }, []);

  if (data.length === 0)
    return <p className="text-sm text-muted-foreground">{t.quests.loading}</p>;

  const maxXp = Math.max(10, ...data.map((day) => day.xp));
  const plotWidth = WIDTH - LEFT - RIGHT;
  const plotHeight = HEIGHT - TOP - BOTTOM;
  const barWidth = 14;
  const gap = (plotWidth - data.length * barWidth) / (data.length - 1);
  const ticks = [0, Math.round(maxXp / 2), maxXp];

  return (
    <section className="mb-8 rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-2 font-bold">{t.quests.activity}</h2>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={t.quests.chartLabel}
        className="w-full max-w-xl overflow-visible"
      >
        {ticks.map((tick) => {
          const y = TOP + plotHeight - (tick / maxXp) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={LEFT}
                x2={WIDTH - RIGHT}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.15"
              />
              <text
                x={LEFT - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-current text-[10px] text-muted-foreground"
              >
                {formatNumber(tick)}
              </text>
            </g>
          );
        })}
        <text
          x={8}
          y={TOP + plotHeight / 2}
          transform={`rotate(-90 8 ${TOP + plotHeight / 2})`}
          textAnchor="middle"
          className="fill-current text-[10px] text-muted-foreground"
        >
          XP
        </text>
        {data.map((day, index) => {
          const height = (day.xp / maxXp) * plotHeight;
          const x = LEFT + index * (barWidth + gap);
          const y = TOP + plotHeight - height;
          return (
            <g key={day.date}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(height, 1)}
                rx={4}
                fill="hsl(var(--lingo-primary))"
              >
                <title>
                  {t.quests.chartTooltip(day.date, formatNumber(day.xp))}
                </title>
              </rect>
              <text
                x={x + barWidth / 2}
                y={HEIGHT - 8}
                textAnchor="middle"
                className="fill-current text-[9px] text-muted-foreground"
              >
                {index % 2 === data.length % 2 ? "" : shortDate(day.date)}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
};

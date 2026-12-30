import { Card } from "@/components/ui/card";
import { formatNumber, locale } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { SKILLS } from "@/lib/skills";

/** One fixed colour per skill, also in the legend. */
const COLORS = [
  "hsl(var(--lingo-primary))",
  "hsl(var(--lingo-info))",
  "hsl(var(--lingo-gold))",
  "hsl(var(--skill-listening))",
  "hsl(var(--skill-writing))",
  "hsl(var(--skill-speaking))",
];

export const WeekChart = ({
  days,
}: {
  days: { date: string; minutes: number[] }[];
}) => {
  const totals = days.map((d) => d.minutes.reduce((a, b) => a + b, 0));
  const most = Math.max(1, ...totals);
  const used = SKILLS.map((skill, i) => ({ skill, i })).filter(({ i }) =>
    days.some((d) => d.minutes[i] > 0)
  );
  const weekday = (date: string) =>
    new Date(`${date}T12:00:00Z`).toLocaleDateString(
      locale.lang === "fa" ? "fa-IR" : "de-DE",
      { weekday: "short" }
    );
  return (
    <Card>
      <ol className="flex h-52 items-end gap-2 sm:gap-4">
        {days.map((day, d) => (
          <li key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs text-muted-foreground">
            <span>
              {totals[d] > 0 && p.stats.minutes(Math.max(1, Math.round(totals[d])))}
            </span>
            <span
              aria-hidden
              className="flex w-full max-w-12 flex-col-reverse gap-[2px] overflow-hidden rounded-t-md"
              style={{ height: `${(totals[d] / most) * 75}%` }}
            >
              {day.minutes.map(
                (minutes, i) =>
                  minutes > 0 && (
                    <span key={i} style={{ flexGrow: minutes, background: COLORS[i] }} />
                  )
              )}
            </span>
            <span>{weekday(day.date)}</span>
          </li>
        ))}
      </ol>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {used.map(({ skill, i }) => (
          <li key={skill} className="flex items-center gap-2">
            <span aria-hidden className="h-3 w-3 rounded-sm" style={{ background: COLORS[i] }} />
            {p.skills[skill]}:{" "}
            {p.stats.minutes(
              Number(
                days.reduce((sum, day) => sum + day.minutes[i], 0).toFixed(1)
              )
            )}
          </li>
        ))}
      </ul>
      <p className="sr-only">
        {days
          .map((day, d) => `${weekday(day.date)}: ${formatNumber(Math.round(totals[d]))}`)
          .join(", ")}
      </p>
    </Card>
  );
};

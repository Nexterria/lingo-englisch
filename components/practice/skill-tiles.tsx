import { Progress } from "@/components/ui/progress";
import { TileLink } from "@/components/ui/tile-link";
import { getSkillStats } from "@/db/practice";
import { p } from "@/lib/i18n/practice";
import { PRACTICE_SKILLS, SKILL_EMOJI } from "@/lib/skills";

/** The four skills with the share of right answers, from saved results. */
export const SkillTiles = async () => {
  const stats = await getSkillStats();
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {PRACTICE_SKILLS.map((skill) => {
        const own = stats.find((s) => s.skill === skill)!;
        return (
          <li key={skill}>
            <TileLink
              href={`/practice/${skill}`}
              emoji={SKILL_EMOJI[skill]}
              title={p.skills[skill]}
              text={p.practice[skill]}
            >
              <span className="mt-3 block">
                <Progress
                  value={own.accuracy ?? 0}
                  aria-label={p.skills[skill]}
                  className="h-2"
                />
                <span className="mt-1 block text-sm text-muted-foreground">
                  {own.accuracy === null
                    ? p.practice.noAnswers
                    : p.practice.accuracy(own.accuracy, own.answers)}
                </span>
              </span>
            </TileLink>
          </li>
        );
      })}
    </ul>
  );
};

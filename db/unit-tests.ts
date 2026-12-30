import { cache } from "react";

import { and, eq, inArray } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { newSeed } from "@/lib/practice/seed";
import type { PracticeItem } from "@/lib/practice/types";
import { checkpointFrom } from "@/lib/practice/unit-test";
import { exerciseSkill } from "@/lib/skills";
import { seededRandom, shuffle } from "@/lib/vocab-quiz";
import { exerciseWord } from "@/lib/word-review";

import db from "./drizzle";
import { getUnits, statuses } from "./queries";
import { challenges, gameResults, units } from "./schema";

/** Passed tests as "checkpoint|A1|Family". */
export const getPassedTests = cache(async () => {
  const rows = await db
    .selectDistinct({ game: gameResults.game, topic: gameResults.topic })
    .from(gameResults)
    .where(
      and(
        eq(gameResults.userId, (await auth()).userId ?? ""),
        inArray(gameResults.game, ["checkpoint", "final"]),
        gameResults.won
      )
    );
  return new Set(rows.map((r) => `${r.game}|${r.topic}`));
});

/**
 * Tasks from the finished lessons of a unit: the checkpoint after half of
 * them, the final test after all. Empty when it is too early.
 */
export const getUnitTest = async (
  unitId: number,
  game: "checkpoint" | "final"
) => {
  const [row] = await db.select().from(units).where(eq(units.id, unitId));
  const unit =
    row && (await getUnits(row.level)).find((u) => u.id === unitId);
  if (!unit) return null;
  const done = unit.lessons.filter((l) => l.completed);
  const needed =
    game === "final" ? unit.lessons.length : checkpointFrom(unit.lessons.length);
  const result = { level: unit.level, title: unit.title };
  if (done.length < needed || done.length === 0)
    return { ...result, items: [] as PracticeItem[] };

  const list = await db.query.challenges.findMany({
    where: and(
      inArray(
        challenges.lessonId,
        done.map((l) => l.id)
      ),
      inArray(challenges.type, ["ASSIST", "SELECT", "LISTEN_TYPE", "ORDER"]),
      statuses ? inArray(challenges.validationStatus, statuses) : undefined
    ),
    with: { challengeOptions: true },
  });
  const random = seededRandom(newSeed());
  const seen = new Set<string>();
  const items = shuffle(list, random).flatMap((c): PracticeItem[] => {
    const right = c.challengeOptions
      .filter((o) => o.correct)
      .sort((a, b) => a.position - b.position)
      .map((o) => o.text);
    // the same word or sentence only once in a test
    const key = `${c.type}${right.join(" ")}`;
    if (right.length === 0 || seen.has(key)) return [];
    seen.add(key);
    const base = {
      id: String(c.id),
      meta: {
        ...exerciseSkill(c.type, c.part),
        kind: "test",
        ref: `${unit.level}|${unit.title}`,
        term:
          exerciseWord(c.type, c.part, c.question, c.challengeOptions) ??
          undefined,
      },
    };
    if (c.type === "ORDER")
      return /[\u0600-\u06FF]/.test(c.question) && right.length > 2
        ? [
            {
              ...base,
              type: "order",
              hint: c.question,
              parts: right,
              tiles: shuffle(right, random),
            },
          ]
        : [];
    if (c.type === "LISTEN_TYPE")
      return [{ ...base, type: "dictation", text: right[0] }];
    return c.challengeOptions.length > 1
      ? [
          {
            ...base,
            type: "choice",
            question: c.question,
            options: shuffle(
              c.challengeOptions.map((o) => o.text),
              random
            ),
            answer: right[0],
          },
        ]
      : [];
  });
  return { ...result, items: items.slice(0, game === "final" ? 15 : 8) };
};

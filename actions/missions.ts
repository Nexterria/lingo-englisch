"use server";

import { and, desc, eq } from "drizzle-orm";

import { givePoints } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { missionRuns, type MissionMessage } from "@/db/schema";
import { dbPauseStore } from "@/lib/ai/chat-service";
import {
  MAX_MISSION_CHARS,
  missionPrompt,
  readMissionReply,
} from "@/lib/ai/mission-prompt";
import { saveMistake } from "@/lib/ai/mistakes";
import { configuredProviders } from "@/lib/ai/providers";
import { askAi } from "@/lib/ai/router";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";
import { locale } from "@/lib/i18n";
import { MISSION_XP, missionById } from "@/lib/missions";

export type MissionRun = {
  id: number;
  messages: MissionMessage[];
  goalsDone: number[];
  won: boolean;
};

const user = async () => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  return userId;
};

const toRun = (row: typeof missionRuns.$inferSelect): MissionRun => ({
  id: row.id,
  messages: row.messages,
  goalsDone: row.goalsDone,
  won: row.status === "won",
});

/** A new conversation; an old one that was not finished is replaced. */
export const startMission = async (missionId: string) => {
  const userId = await user();
  const mission = missionById(missionId);
  if (!mission) throw new Error("Unknown mission.");
  await db
    .delete(missionRuns)
    .where(
      and(
        eq(missionRuns.userId, userId),
        eq(missionRuns.missionId, missionId),
        eq(missionRuns.status, "open")
      )
    );
  const [row] = await db
    .insert(missionRuns)
    .values({
      userId,
      missionId,
      messages: [{ role: "ai", text: mission.opening }],
    })
    .returning();
  return toRun(row);
};

export const getOpenMission = async (missionId: string) => {
  const userId = await user();
  const row = await db.query.missionRuns.findFirst({
    where: and(
      eq(missionRuns.userId, userId),
      eq(missionRuns.missionId, missionId),
      eq(missionRuns.status, "open")
    ),
    orderBy: desc(missionRuns.id),
  });
  return row ? toRun(row) : null;
};

const running: Set<number> = ((
  globalThis as { __lingoMissions?: Set<number> }
).__lingoMissions ??= new Set<number>());

/**
 * The learner's next line. It is saved before the AI is asked, so nothing
 * is lost when no provider answers: text = null asks again.
 */
export const sayInMission = async (
  runId: number,
  text: string | null,
  localDate: string
): Promise<{ run?: MissionRun; error?: "busy" | "ai" | "text" }> => {
  const userId = await user();
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");
  const line = text?.trim();
  if (text !== null && (!line || line.length > MAX_MISSION_CHARS))
    return { error: "text" };
  if (running.has(runId)) return { error: "busy" };
  running.add(runId);
  try {
    const row = await db.query.missionRuns.findFirst({
      where: and(eq(missionRuns.id, runId), eq(missionRuns.userId, userId)),
    });
    const mission = row && missionById(row.missionId);
    if (!row || !mission) throw new Error("Mission not found.");
    if (row.status === "won") return { run: toRun(row) };

    const messages = [...row.messages];
    if (line) {
      // an unanswered line is still there: this one replaces it
      if (messages.at(-1)?.role === "me") messages.pop();
      messages.push({ role: "me", text: line });
      await db
        .update(missionRuns)
        .set({ messages })
        .where(eq(missionRuns.id, runId));
    }
    if (messages.at(-1)?.role !== "me") return { run: toRun(row) };

    // somebody is waiting: no long timeouts, but a second try
    const providers = configuredProviders().map((p) => ({
      ...p,
      timeoutMs: Math.min(p.timeoutMs, 20_000),
    }));
    let reply: ReturnType<typeof readMissionReply> = null;
    for (let attempt = 0; attempt < 2 && !reply; attempt++) {
      const result = await askAi({
        messages: missionPrompt(mission, messages, row.goalsDone, locale.lang),
        // second try: start with another provider
        providers: attempt ? [...providers.slice(1), ...providers.slice(0, 1)] : providers,
        store: dbPauseStore,
      });
      if (!result.ok) break;
      reply = readMissionReply(result.text, mission.goals.length);
    }
    if (!reply) return { error: "ai", run: toRun({ ...row, messages }) };

    if (reply.fix) {
      messages[messages.length - 1] = { ...messages.at(-1)!, fix: reply.fix };
      await saveMistake(userId, reply.fix, "mission", new Date());
    }
    messages.push({ role: "ai", text: reply.reply, hint: reply.hint });
    const goalsDone = [...new Set([...row.goalsDone, ...reply.goals])].sort();
    const won = goalsDone.length === mission.goals.length;
    const [saved] = await db
      .update(missionRuns)
      .set({ messages, goalsDone, status: won ? "won" : "open" })
      .where(eq(missionRuns.id, runId))
      .returning();
    if (won) await givePoints(userId, localDate, MISSION_XP, { uses: 1 });
    return { run: toRun(saved) };
  } finally {
    running.delete(runId);
  }
};

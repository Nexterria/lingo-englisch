import { and, desc, eq, inArray, lt, ne } from "drizzle-orm";

import db from "@/db/drizzle";
import { aiPauses, chatMessages } from "@/db/schema";
import { locale } from "@/lib/i18n";

import { learnerSummary } from "./learner";
import { buildContext, isChatMode, MAX_STORED_MESSAGES } from "./prompts";
import { configuredProviders, longestAnswerMs } from "./providers";
import { askAi, type PauseStore } from "./router";

/** Pauses in the database, so they survive a restart. */
export const dbPauseStore: PauseStore = {
  get: async (key) => {
    const row = await db.query.aiPauses.findFirst({
      where: eq(aiPauses.key, key),
    });
    return row
      ? { until: row.until, strikes: row.strikes, kind: row.kind }
      : undefined;
  },
  set: async (key, pause) => {
    await db
      .insert(aiPauses)
      .values({ key, ...pause })
      .onConflictDoUpdate({ target: aiPauses.key, set: pause });
  },
  clear: async (key) => {
    await db.delete(aiPauses).where(eq(aiPauses.key, key));
  },
};

// Replies being written by this server process. A pending reply that is not
// in here was cut off by a restart.
const running: Set<number> = ((
  globalThis as { __lingoChat?: Set<number> }
).__lingoChat ??= new Set<number>());

export const isRunning = (id: number) => running.has(id);

/** Writes the reply for a pending assistant message. */
export const writeReply = async (assistantId: number, force = false) => {
  if (running.has(assistantId)) return;
  running.add(assistantId);
  try {
    const reply = await db.query.chatMessages.findFirst({
      where: eq(chatMessages.id, assistantId),
    });
    if (!reply || reply.status !== "pending") return;

    const history = await db
      .select({ role: chatMessages.role, content: chatMessages.content })
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, reply.userId),
          lt(chatMessages.id, assistantId),
          ne(chatMessages.status, "error"),
          ne(chatMessages.status, "pending")
        )
      )
      .orderBy(desc(chatMessages.id))
      .limit(40);
    history.reverse();

    const mode = isChatMode(reply.mode) ? reply.mode : "talk";
    const result = await askAi({
      messages: buildContext(
        history,
        mode,
        locale.lang,
        undefined,
        ["translate", "ask"].includes(mode) ? "" : await learnerSummary()
      ),
      providers: configuredProviders(),
      store: dbPauseStore,
      force,
    });

    const update = result.ok
      ? {
          status: "done" as const,
          content: result.text,
          provider: result.provider,
          error: null,
          errorKind: null,
        }
      : result.kind === "limits"
        ? {
            status: "error" as const,
            errorKind: "limits",
            error: result.until.toISOString(),
          }
        : result.kind === "failed"
          ? {
              status: "error" as const,
              errorKind: "failed",
              error: JSON.stringify(result.reasons),
            }
          : { status: "error" as const, errorKind: "none", error: null };
    await db
      .update(chatMessages)
      .set(update)
      .where(eq(chatMessages.id, assistantId));
  } catch (error) {
    console.error("chat reply failed:", (error as Error)?.message);
    await db
      .update(chatMessages)
      .set({ status: "error", errorKind: "failed", error: "[]" })
      .where(eq(chatMessages.id, assistantId))
      .catch(() => undefined);
  } finally {
    running.delete(assistantId);
  }
};

/** Pending replies that no process is writing any more (restart). */
export const markInterrupted = async (userId: string) => {
  const pending = await db
    .select({ id: chatMessages.id, createdAt: chatMessages.createdAt })
    .from(chatMessages)
    .where(
      and(eq(chatMessages.userId, userId), eq(chatMessages.status, "pending"))
    );
  const limit = longestAnswerMs(configuredProviders());
  const now = Date.now();
  const lost = pending
    .filter(
      (row) =>
        (!running.has(row.id) && now - row.createdAt.getTime() > 10_000) ||
        now - row.createdAt.getTime() > limit
    )
    .map((row) => row.id);
  if (lost.length)
    await db
      .update(chatMessages)
      .set({ status: "error", errorKind: "interrupted", error: null })
      .where(inArray(chatMessages.id, lost));
};

/** At most 200 messages per user: the oldest go. */
export const trimHistory = async (userId: string) => {
  const keep = await db
    .select({ id: chatMessages.id })
    .from(chatMessages)
    .where(eq(chatMessages.userId, userId))
    .orderBy(desc(chatMessages.id))
    .offset(MAX_STORED_MESSAGES - 1)
    .limit(1);
  if (keep[0])
    await db
      .delete(chatMessages)
      .where(
        and(eq(chatMessages.userId, userId), lt(chatMessages.id, keep[0].id))
      );
};

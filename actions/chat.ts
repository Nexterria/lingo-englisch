"use server";

import { and, asc, eq } from "drizzle-orm";
import { after } from "next/server";

import db from "@/db/drizzle";
import { chatMessages } from "@/db/schema";
import {
  dbPauseStore,
  markInterrupted,
  trimHistory,
  writeReply,
} from "@/lib/ai/chat-service";
import { collectMistakes } from "@/lib/ai/mistakes";
import { isChatMode, MAX_MESSAGE_CHARS } from "@/lib/ai/prompts";
import { configuredProviders } from "@/lib/ai/providers";
import { providerStatus } from "@/lib/ai/router";
import { auth } from "@/lib/auth";

export type ChatState = Awaited<ReturnType<typeof getChat>>;

const user = async () => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  return userId;
};

/** Messages and provider status; the page asks every 1.5 s while waiting. */
export const getChat = async () => {
  const userId = await user();
  await markInterrupted(userId);
  const providers = configuredProviders();
  const [messages, status] = await Promise.all([
    db
      .select({
        id: chatMessages.id,
        role: chatMessages.role,
        content: chatMessages.content,
        mode: chatMessages.mode,
        status: chatMessages.status,
        provider: chatMessages.provider,
        error: chatMessages.error,
        errorKind: chatMessages.errorKind,
        createdAt: chatMessages.createdAt,
      })
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(asc(chatMessages.id)),
    providerStatus(providers, dbPauseStore),
  ]);
  return {
    configured: providers.length > 0,
    messages: messages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
    status: status.map((s) => ({
      name: s.name,
      state: s.state,
      until: s.until?.toISOString() ?? null,
    })),
  };
};

const hasPending = async (userId: string) =>
  !!(await db.query.chatMessages.findFirst({
    where: and(
      eq(chatMessages.userId, userId),
      eq(chatMessages.status, "pending")
    ),
    columns: { id: true },
  }));

/** Save the message first, then answer in the background. */
export const sendChatMessage = async (text: string, mode: string) => {
  const userId = await user();
  const content = text.trim();
  if (!content) return { error: "empty" as const };
  if (content.length > MAX_MESSAGE_CHARS) return { error: "tooLong" as const };
  if (!isChatMode(mode)) return { error: "mode" as const };
  if (configuredProviders().length === 0) return { error: "none" as const };
  await markInterrupted(userId);
  if (await hasPending(userId)) return { error: "busy" as const };

  await db.insert(chatMessages).values({ userId, role: "user", content, mode });
  const [reply] = await db
    .insert(chatMessages)
    .values({ userId, role: "assistant", mode, status: "pending" })
    .returning({ id: chatMessages.id });
  await trimHistory(userId);
  after(async () => {
    await writeReply(reply.id);
    await collectMistakes(userId);
  });
  return { ok: true as const };
};

/** "Nochmal": at once after a failure, not past a limit. */
export const retryChatMessage = async (id: number) => {
  const userId = await user();
  await markInterrupted(userId);
  if (await hasPending(userId)) return { error: "busy" as const };
  const [reply] = await db
    .update(chatMessages)
    .set({
      status: "pending",
      error: null,
      errorKind: null,
      createdAt: new Date(),
    })
    .where(
      and(
        eq(chatMessages.id, id),
        eq(chatMessages.userId, userId),
        eq(chatMessages.role, "assistant"),
        eq(chatMessages.status, "error")
      )
    )
    .returning({ id: chatMessages.id });
  if (!reply) return { error: "notFound" as const };
  after(() => writeReply(reply.id, true));
  return { ok: true as const };
};

/** "Neues Gespräch": deletes the whole chat (after asking in the page). */
export const clearChat = async () => {
  const userId = await user();
  await db.delete(chatMessages).where(eq(chatMessages.userId, userId));
  return { ok: true as const };
};

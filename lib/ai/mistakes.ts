import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm";

import db from "@/db/drizzle";
import { chatMessages, userMistakes } from "@/db/schema";
import { locale } from "@/lib/i18n";
import { usableMistake } from "@/lib/word-review";

import { dbPauseStore } from "./chat-service";
import { parseJson } from "./json";
import { configuredProviders } from "./providers";
import { askAi } from "./router";

type Mistake = { wrong: string; right: string; why?: string };

/** The morning after: a mistake is practised the next day, not at once. */
export const nextMorning = (from: Date) => {
  const due = new Date(from);
  due.setUTCDate(due.getUTCDate() + 1);
  due.setUTCHours(3, 0, 0, 0);
  return due.toISOString();
};

export const saveMistake = async (
  userId: string,
  mistake: Mistake,
  source: (typeof userMistakes.$inferInsert)["source"],
  madeAt: Date
) => {
  await db
    .insert(userMistakes)
    .values({
      userId,
      wrong: mistake.wrong.trim(),
      right: mistake.right.trim(),
      why:
        typeof mistake.why === "string"
          ? mistake.why.trim().slice(0, 300) || null
          : null,
      source,
      dueAt: nextMorning(madeAt),
    })
    // the same mistake again: practise it from the start
    .onConflictDoUpdate({
      target: [userMistakes.userId, userMistakes.right],
      set: { reps: 0, intervalDays: 0, dueAt: nextMorning(madeAt) },
    });
};

const prompt = () => `You read messages an English learner wrote in a chat. Find sentences written in English that have a real mistake in grammar, word choice or spelling.
Ignore messages in other languages, single foreign words, names, missing capitals and punctuation, and normal chat style.
Answer only with a JSON array of at most 6 items: [{"id": message number, "wrong": "the learner's sentence, exactly as written", "right": "the sentence corrected, changing as little as possible", "why": "one short reason in ${locale.lang === "fa" ? "Persian (Farsi)" : "German"}"}]. Sentences of at most 12 words; shorten longer ones to the part with the mistake, the same way in both. Empty array if there is nothing.`;

const BATCH = 10;
const WAIT_AFTER_FAILURE = 30 * 60_000;
const state = ((
  globalThis as { __lingoMistakes?: { running: boolean; notBefore: number } }
).__lingoMistakes ??= { running: false, notBefore: 0 });

/** Looks through new chat messages once and keeps the mistakes to practise. */
export const collectMistakes = async (userId: string) => {
  if (state.running || Date.now() < state.notBefore) return;
  const providers = configuredProviders();
  if (providers.length === 0) return;
  state.running = true;
  try {
    const open = await db
      .select({
        id: chatMessages.id,
        content: chatMessages.content,
        mode: chatMessages.mode,
        createdAt: chatMessages.createdAt,
      })
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, userId),
          eq(chatMessages.role, "user"),
          isNull(chatMessages.checkedAt),
          ne(chatMessages.status, "error")
        )
      )
      .orderBy(asc(chatMessages.id))
      .limit(BATCH);
    if (open.length === 0) return;

    // questions and texts to translate are not the learner's own English
    const own = open.filter(
      (m) =>
        ["talk", "correct", "writing", "tutor"].includes(m.mode) &&
        /[A-Za-z]{2}/.test(m.content) &&
        !/[\u0600-\u06FF]/.test(m.content)
    );
    if (own.length > 0) {
      const result = await askAi({
        messages: [
          { role: "system", content: prompt() },
          {
            role: "user",
            content: own
              .map((m) => `${m.id}: ${m.content.slice(0, 600)}`)
              .join("\n"),
          },
        ],
        providers,
        store: dbPauseStore,
      });
      const found = result.ok
        ? parseJson<(Mistake & { id: number })[]>(result.text)
        : null;
      if (!Array.isArray(found)) {
        state.notBefore = Date.now() + WAIT_AFTER_FAILURE;
        return;
      }
      const flat = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, " ");
      for (const mistake of found) {
        const message = own.find((m) => m.id === Number(mistake?.id));
        if (!message || !usableMistake(mistake.wrong, mistake.right)) continue;
        // only what was really written, nothing the model made up
        if (!flat(message.content).includes(flat(mistake.wrong).trim()))
          continue;
        await saveMistake(userId, mistake, "chat", message.createdAt);
      }
    }
    await db
      .update(chatMessages)
      .set({ checkedAt: new Date() })
      .where(
        inArray(
          chatMessages.id,
          open.map((m) => m.id)
        )
      );
  } catch (error) {
    state.notBefore = Date.now() + WAIT_AFTER_FAILURE;
    console.error("collecting mistakes failed:", (error as Error)?.message);
  } finally {
    state.running = false;
  }
};

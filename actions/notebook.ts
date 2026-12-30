"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import db from "@/db/drizzle";
import { createWordReview } from "@/db/reviews";
import {
  diaryEntries,
  exerciseAttempts,
  userMistakes,
  wordNotes,
  words,
  type DiaryFix,
} from "@/db/schema";
import { dbPauseStore } from "@/lib/ai/chat-service";
import { parseJson } from "@/lib/ai/json";
import { saveMistake } from "@/lib/ai/mistakes";
import { configuredProviders } from "@/lib/ai/providers";
import { askAi } from "@/lib/ai/router";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";
import { locale } from "@/lib/i18n";
import { usableMistake } from "@/lib/word-review";

const user = async () => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  return userId;
};

const MAX_DIARY = 3000;

/** Puts a word in the notebook and, if the dictionary has it, the review. */
export const noteWord = async (term: string) => {
  const userId = await user();
  const clean = term.trim().slice(0, 80);
  if (!/[A-Za-z]/.test(clean)) throw new Error("Invalid word.");
  await db
    .insert(wordNotes)
    .values({ userId, term: clean })
    .onConflictDoNothing();
  const [word] = await db
    .select({ id: words.id })
    .from(words)
    .where(
      and(sql`lower(${words.english}) = ${clean.toLowerCase()}`, words.taught)
    )
    .limit(1);
  if (word) await createWordReview(userId, word.id);
  revalidatePath("/notebook");
};

export const saveNote = async (
  id: number,
  example: string,
  collection: string
) => {
  const userId = await user();
  await db
    .update(wordNotes)
    .set({
      example: example.trim().slice(0, 300),
      collection: collection.trim().slice(0, 40),
    })
    .where(and(eq(wordNotes.id, id), eq(wordNotes.userId, userId)));
  revalidatePath("/notebook");
};

export const removeNote = async (id: number) => {
  const userId = await user();
  await db
    .delete(wordNotes)
    .where(and(eq(wordNotes.id, id), eq(wordNotes.userId, userId)));
  revalidatePath("/notebook");
};

/** A wrong correction (the AI can be mistaken) leaves the practice. */
export const removeMistake = async (id: number) => {
  const userId = await user();
  await db
    .delete(userMistakes)
    .where(and(eq(userMistakes.id, id), eq(userMistakes.userId, userId)));
  revalidatePath("/notebook");
};

export const saveDiary = async (content: string, localDate: string) => {
  const userId = await user();
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");
  const text = content.trim().slice(0, MAX_DIARY);
  if (!text) return;
  const known = await db.query.diaryEntries.findFirst({
    where: and(
      eq(diaryEntries.userId, userId),
      eq(diaryEntries.entryDate, localDate)
    ),
  });
  await db
    .insert(diaryEntries)
    .values({ userId, entryDate: localDate, content: text })
    .onConflictDoUpdate({
      target: [diaryEntries.userId, diaryEntries.entryDate],
      set: { content: text, fixes: null, updatedAt: new Date() },
    });
  // the first entry of a day is one piece of writing practice
  if (!known)
    await db.insert(exerciseAttempts).values({
      userId,
      activityDate: localDate,
      skill: "writing",
      kind: "diary",
      ref: localDate,
      active: true,
      correct: true,
    });
  revalidatePath("/notebook");
};

/** Optional: the AI reads one entry. Only when the learner asks for it. */
export const checkDiary = async (
  id: number
): Promise<{ error?: "none" | "ai" }> => {
  const userId = await user();
  const entry = await db.query.diaryEntries.findFirst({
    where: and(eq(diaryEntries.id, id), eq(diaryEntries.userId, userId)),
  });
  if (!entry) throw new Error("Entry not found.");
  const providers = configuredProviders();
  if (providers.length === 0) return { error: "none" };
  const result = await askAi({
    messages: [
      {
        role: "system",
        content: `You correct the diary of an English learner. Answer only with a JSON array of at most 8 items: [{"wrong": "a part of the text exactly as written, at most 12 words", "right": "the same part corrected, changing as little as possible", "why": "one short reason in ${locale.lang === "fa" ? "Persian (Farsi)" : "German"}"}]. Only real mistakes in grammar, spelling or word choice. Empty array if everything is right.`,
      },
      { role: "user", content: entry.content },
    ],
    providers: providers.map((p) => ({
      ...p,
      timeoutMs: Math.min(p.timeoutMs, 20_000),
    })),
    store: dbPauseStore,
  });
  const found = result.ok ? parseJson<DiaryFix[]>(result.text) : null;
  if (!Array.isArray(found)) return { error: "ai" };
  // only what was really written, nothing the model made up
  const fixes = found
    .filter(
      (f) =>
        typeof f?.wrong === "string" &&
        typeof f.right === "string" &&
        f.wrong !== f.right &&
        entry.content.includes(f.wrong)
    )
    .slice(0, 8)
    .map((f) => ({
      wrong: f.wrong,
      right: f.right,
      why: typeof f.why === "string" ? f.why.slice(0, 300) : "",
    }));
  await db.update(diaryEntries).set({ fixes }).where(eq(diaryEntries.id, id));
  for (const fix of fixes)
    if (usableMistake(fix.wrong, fix.right))
      await saveMistake(userId, fix, "diary", new Date());
  revalidatePath("/notebook");
  return {};
};

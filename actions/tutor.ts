"use server";

import { getGrammarTree, getLearnerLevel } from "@/db/practice";
import db from "@/db/drizzle";
import { aiExercises } from "@/db/schema";
import { dbPauseStore } from "@/lib/ai/chat-service";
import { readAiExercises, type AiExercise } from "@/lib/ai/exercises";
import {
  answerPrompt,
  readAnswerCheck,
  type AnswerCheck,
} from "@/lib/ai/judge";
import { configuredProviders, quickProviders } from "@/lib/ai/providers";
import { askAi } from "@/lib/ai/router";
import { auth } from "@/lib/auth";
import { locale } from "@/lib/i18n";
import { situationById } from "@/lib/practice/situations";

const user = async () => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  return userId;
};

/** Five gap sentences about one topic. Nothing is saved here. */
export const makeExercises = async (
  slug: string
): Promise<{ exercises: AiExercise[]; error?: "none" | "ai" }> => {
  await user();
  const topic = (await getGrammarTree()).find((node) => node.slug === slug);
  if (!topic) throw new Error("Topic not found.");
  const providers = configuredProviders();
  if (providers.length === 0) return { exercises: [], error: "none" };
  const result = await askAi({
    messages: [
      {
        role: "system",
        content: `You write exercises for an English learner at CEFR level ${await getLearnerLevel()}. Answer only with a JSON array of 5 items: [{"sentence": "an everyday English sentence of at most 10 very common words with exactly one gap written as ___", "options": ["three different options for the gap, exactly one of them right"], "answer": "the right option", "explanation": "one short sentence in Persian (Farsi) on why it is right"}]`,
      },
      { role: "user", content: `Grammar topic: ${slug.replaceAll("-", " ")}` },
    ],
    providers: providers.map((p) => ({
      ...p,
      timeoutMs: Math.min(p.timeoutMs, 25_000),
    })),
    store: dbPauseStore,
  });
  const exercises = result.ok ? readAiExercises(result.text) : [];
  return exercises.length ? { exercises } : { exercises, error: "ai" };
};

/**
 * Second look at an answer in a situation that the word list did not
 * understand. null: no AI available, the page offers choices.
 */
export const checkAnswer = async (
  situationId: string,
  stepId: string,
  answer: string
): Promise<AnswerCheck | null> => {
  await user();
  const step = situationById(situationId)?.steps[stepId];
  if (!step?.branches || typeof answer !== "string" || !answer.trim())
    return null;
  const result = await askAi({
    messages: answerPrompt(step, answer.trim().slice(0, 200), locale.lang),
    providers: quickProviders(),
    store: dbPauseStore,
  });
  return result.ok ? readAnswerCheck(result.text, step.branches.length) : null;
};

/** The learner keeps one exercise; it stays marked as unverified. */
export const keepExercise = async (slug: string, exercise: AiExercise) => {
  const userId = await user();
  // checked again: this comes from the browser
  const [clean] = readAiExercises(JSON.stringify([exercise]));
  const known = (await getGrammarTree()).some((node) => node.slug === slug);
  if (!clean || !known) throw new Error("Invalid exercise.");
  await db
    .insert(aiExercises)
    .values({ userId, topic: slug, ...clean, validationStatus: "unverified" })
    .onConflictDoNothing();
};

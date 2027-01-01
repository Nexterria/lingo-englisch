import { NextResponse } from "next/server";

import { dbPauseStore } from "@/lib/ai/chat-service";
import { readVerdict, speakingPrompt, type Verdict } from "@/lib/ai/judge";
import { quickProviders } from "@/lib/ai/providers";
import { askAi } from "@/lib/ai/router";
import { audioExtension, MAX_AUDIO_BYTES, transcribe } from "@/lib/ai/speech";
import { auth } from "@/lib/auth";
import { locale } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { sameSentence } from "@/lib/practice/diff";

export const dynamic = "force-dynamic";

const key = () => process.env.GROQ_API_KEY?.trim();

/** What the microphone button needs to know. */
export const GET = async () => {
  let https: string | null = null;
  try {
    const url = new URL(process.env.HTTPS_URL?.trim() ?? "");
    if (url.protocol === "https:") https = url.origin;
  } catch {
    // no secure address set
  }
  return NextResponse.json({ ai: !!key(), https });
};

const fail = (error: "limit" | "error" | "invalid", status: number) =>
  NextResponse.json({ error }, { status });

/** A recording in, what was understood (and a judgement) out. */
export const POST = async (request: Request) => {
  const { userId } = await auth();
  if (!userId) return fail("invalid", 401);
  // only from our own pages
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host"))
    return fail("invalid", 403);
  const apiKey = key();
  if (!apiKey) return fail("error", 503);
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_BYTES + 10_000)
    return fail("invalid", 413);

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const target = form?.get("target");
  if (
    !(audio instanceof Blob) ||
    !audio.size ||
    audio.size > MAX_AUDIO_BYTES ||
    !audioExtension(audio.type)
  )
    return fail("invalid", 400);

  const transcript = await transcribe(audio, apiKey);
  if (!transcript.ok) return fail(transcript.kind, 502);
  const heard = transcript.text;
  if (!heard || typeof target !== "string" || !target.trim())
    return NextResponse.json({ heard });
  return NextResponse.json({ heard, verdict: await judge(target.slice(0, 300), heard) });
};

const judge = async (target: string, heard: string): Promise<Verdict | null> => {
  // every word right: no AI needed
  if (sameSentence(target, heard))
    return { rating: "good", tip: p.speaking.allRight };
  const result = await askAi({
    messages: speakingPrompt(target, heard, locale.lang),
    providers: quickProviders(),
    store: dbPauseStore,
  });
  return result.ok ? readVerdict(result.text) : null;
};

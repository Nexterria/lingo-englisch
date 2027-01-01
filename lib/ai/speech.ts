/**
 * Speech to text with Whisper at Groq (same free key as the chat). Runs on
 * the server only; the recording is passed on and not stored here.
 * https://console.groq.com/docs/speech-to-text
 */
const URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const MODELS = ["whisper-large-v3-turbo", "whisper-large-v3"];
const TIMEOUT = 20_000;

export const MAX_AUDIO_BYTES = 5_000_000;

/** Browsers record mp4 (Safari) or webm/ogg (Chrome, Firefox). */
export const audioExtension = (type: string) => {
  const kind = type.split(";")[0].trim().toLowerCase();
  const known: Record<string, string> = {
    "audio/mp4": "m4a",
    "audio/x-m4a": "m4a",
    "audio/aac": "m4a",
    "video/mp4": "mp4",
    "audio/webm": "webm",
    "video/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
  };
  return known[kind] ?? null;
};

type Segment = { avg_logprob?: number };

/**
 * For silence Whisper invents one of these, but it is less sure than with
 * real speech (about -0.3 instead of -0.1). no_speech_prob is always 0 at Groq.
 */
const INVENTED = /^(thank you|thanks|thank you for watching|thanks for watching|you|bye|okay)$/;
const UNSURE = -0.2;

export const spokenPart = (data: { text?: unknown; segments?: Segment[] }) => {
  const text = typeof data.text === "string" ? data.text.trim() : "";
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const unsure = !!data.segments?.every((s) => (s.avg_logprob ?? 0) < UNSURE);
  return !words || (unsure && INVENTED.test(words)) ? "" : text.slice(0, 500);
};

export type Transcript =
  | { ok: true; text: string }
  | { ok: false; kind: "limit" | "error" };

export const transcribe = async (
  audio: Blob,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<Transcript> => {
  let kind: "limit" | "error" = "error";
  for (const model of MODELS) {
    const form = new FormData();
    form.set("file", audio, `speech.${audioExtension(audio.type) ?? "webm"}`);
    form.set("model", model);
    form.set("language", "en");
    form.set("temperature", "0");
    form.set("response_format", "verbose_json");
    try {
      const response = await fetchImpl(URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: AbortSignal.timeout(TIMEOUT),
      });
      if (response.ok)
        return { ok: true, text: spokenPart(await response.json()) };
      kind = response.status === 429 ? "limit" : "error";
      console.error("speech:", model, "HTTP", response.status);
    } catch (error) {
      console.error("speech:", model, (error as Error)?.name);
    }
  }
  return { ok: false, kind };
};

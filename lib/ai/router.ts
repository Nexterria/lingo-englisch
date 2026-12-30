/**
 * Free AI providers one after another: when one has reached its limit, the
 * next one answers. All of them speak the same interface
 * (POST {baseUrl}/chat/completions, "Authorization: Bearer KEY").
 * No packages, no browser: this runs on the server only.
 */

export type Provider = {
  id: string;
  name: string;
  baseUrl: string;
  models: string[];
  /** empty for a local model (Ollama) */
  apiKey: string;
  timeoutMs: number;
  /** extra fields for the request, e.g. to switch off thinking */
  extraBody?: Record<string, unknown>;
};

export type PauseKind = "limit" | "key" | "denied" | "error";

export type Pause = { until: Date; strikes: number; kind: PauseKind };

export type PauseStore = {
  get: (key: string) => Promise<Pause | undefined>;
  set: (key: string, pause: Pause) => Promise<void>;
  clear: (key: string) => Promise<void>;
};

export type ChatTurn = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AskResult =
  | { ok: true; text: string; provider: string; model: string }
  | { ok: false; kind: "limits"; until: Date }
  | {
      ok: false;
      kind: "failed";
      reasons: { provider: string; kind: PauseKind; detail: string }[];
    }
  | { ok: false; kind: "none" };

export const MAX_TOKENS = 3000;
const MINUTE = 60_000;
const MAX_LIMIT_PAUSE = 6 * 60 * MINUTE;

export const pauseKey = (provider: Provider, model: string) =>
  `${provider.id}:${model}`;

/** Retry-After: seconds or an HTTP date. */
export const parseRetryAfter = (value: string | null, now: Date) => {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0)
    return new Date(now.getTime() + seconds * 1000);
  const date = Date.parse(value);
  if (Number.isFinite(date) && date > now.getTime()) return new Date(date);
  return undefined;
};

/** Without Retry-After: 1, 4, 16 … minutes, at most 6 hours. */
export const limitPause = (strikes: number) =>
  Math.min(MINUTE * 4 ** strikes, MAX_LIMIT_PAUSE);

/** Errors: 1, 4, then 15 minutes, so a dead provider stops costing time. */
export const errorPause = (strikes: number) =>
  Math.min(MINUTE * 4 ** strikes, 15 * MINUTE);

/** Reasoning models write their thoughts in <think>…</think>. */
export const stripThinking = (text: string) =>
  text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^[\s\S]*?<\/think>/i, "")
    .trim();

type Attempt =
  | { ok: true; text: string }
  | { ok: false; kind: PauseKind; detail: string; retryAfter?: string | null };

const call = async (
  provider: Provider,
  model: string,
  messages: ChatTurn[],
  fetchImpl: typeof fetch
): Promise<Attempt> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), provider.timeoutMs);
  try {
    const response = await fetchImpl(
      `${provider.baseUrl.replace(/\/+$/, "")}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(provider.apiKey
            ? { Authorization: `Bearer ${provider.apiKey}` }
            : {}),
        },
        body: JSON.stringify({
          ...provider.extraBody,
          model,
          messages,
          max_tokens: MAX_TOKENS,
        }),
        signal: controller.signal,
      }
    );
    if (!response.ok) {
      const body = (await response.text().catch(() => "")).slice(0, 500);
      if (response.status === 429 || response.status === 402)
        return {
          ok: false,
          kind: "limit",
          detail: `HTTP ${response.status}`,
          retryAfter: response.headers.get("retry-after"),
        };
      if (response.status === 401 || /api[ _-]?key/i.test(body))
        return { ok: false, kind: "key", detail: `HTTP ${response.status}` };
      if (response.status === 403)
        return { ok: false, kind: "denied", detail: "HTTP 403" };
      return { ok: false, kind: "error", detail: `HTTP ${response.status}` };
    }
    const data = (await response.json().catch(() => null)) as {
      choices?: { message?: { content?: unknown } }[];
    } | null;
    const content = data?.choices?.[0]?.message?.content;
    const text = typeof content === "string" ? stripThinking(content) : "";
    if (!text) return { ok: false, kind: "error", detail: "empty answer" };
    return { ok: true, text };
  } catch (error) {
    const aborted = (error as Error)?.name === "AbortError";
    return {
      ok: false,
      kind: "error",
      detail: aborted ? "timeout" : "network error",
    };
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Ask the first model that has no pause. `force` (the "Nochmal" button)
 * also tries models that only paused after an error, but never one that
 * reached its limit.
 */
export const askAi = async ({
  messages,
  providers,
  store,
  fetchImpl = fetch,
  now = () => new Date(),
  force = false,
}: {
  messages: ChatTurn[];
  providers: Provider[];
  store: PauseStore;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  force?: boolean;
}): Promise<AskResult> => {
  if (providers.length === 0) return { ok: false, kind: "none" };
  const reasons: { provider: string; kind: PauseKind; detail: string }[] = [];
  let earliestLimit: Date | undefined;

  for (const provider of providers)
    models: for (const model of provider.models) {
      const key = pauseKey(provider, model);
      const pause = await store.get(key);
      const paused = pause && pause.until.getTime() > now().getTime();
      if (paused && (pause.kind === "limit" || !force)) {
        if (pause.kind === "limit") {
          if (!earliestLimit || pause.until < earliestLimit)
            earliestLimit = pause.until;
        } else
          reasons.push({
            provider: provider.name,
            kind: pause.kind,
            detail: "paused",
          });
        continue;
      }

      const result = await call(provider, model, messages, fetchImpl);
      if (result.ok) {
        if (pause) await store.clear(key);
        return { ok: true, text: result.text, provider: provider.name, model };
      }

      const at = now();
      if (result.kind === "limit") {
        const strikes = pause?.kind === "limit" ? pause.strikes : 0;
        const until =
          parseRetryAfter(result.retryAfter ?? null, at) ??
          new Date(at.getTime() + limitPause(strikes));
        await store.set(key, { until, strikes: strikes + 1, kind: "limit" });
        if (!earliestLimit || until < earliestLimit) earliestLimit = until;
      } else {
        const strikes = pause && pause.kind !== "limit" ? pause.strikes : 0;
        const failure = {
          until: new Date(at.getTime() + errorPause(strikes)),
          strikes: strikes + 1,
          kind: result.kind,
        };
        // a wrong key is wrong for every model of this provider
        const failed = result.kind === "key" ? provider.models : [model];
        for (const m of failed) await store.set(pauseKey(provider, m), failure);
        reasons.push({
          provider: provider.name,
          kind: result.kind,
          detail: result.detail,
        });
        if (result.kind === "key") break models;
      }
    }

  if (reasons.length === 0 && earliestLimit)
    return { ok: false, kind: "limits", until: earliestLimit };
  return { ok: false, kind: "failed", reasons };
};

export type ProviderStatus = {
  name: string;
  state: "ready" | "limit" | "key" | "denied" | "error";
  until?: Date;
};

/** One line per provider: ready as soon as one of its models is. */
export const providerStatus = async (
  providers: Provider[],
  store: PauseStore,
  now = new Date()
): Promise<ProviderStatus[]> =>
  Promise.all(
    providers.map(async (provider) => {
      const pauses = await Promise.all(
        provider.models.map((model) => store.get(pauseKey(provider, model)))
      );
      const active = pauses.filter(
        (pause): pause is Pause => !!pause && pause.until > now
      );
      if (active.length < provider.models.length)
        return { name: provider.name, state: "ready" as const };
      const first = active.reduce((a, b) => (a.until < b.until ? a : b));
      return { name: provider.name, state: first.kind, until: first.until };
    })
  );

/** In-memory store, for tests. */
export const memoryStore = (): PauseStore & { data: Map<string, Pause> } => {
  const data = new Map<string, Pause>();
  return {
    data,
    get: async (key) => data.get(key),
    set: async (key, pause) => void data.set(key, pause),
    clear: async (key) => void data.delete(key),
  };
};

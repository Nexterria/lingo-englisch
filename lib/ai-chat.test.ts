import assert from "node:assert/strict";
import test from "node:test";

import { boldParts, buildContext, systemPrompt } from "./ai/prompts";
import { configuredProviders } from "./ai/providers";
import {
  askAi,
  limitPause,
  memoryStore,
  parseRetryAfter,
  providerStatus,
  stripThinking,
  type Provider,
} from "./ai/router";

const P = (id: string, models: string[], apiKey = "k"): Provider => ({
  id,
  name: id,
  baseUrl: `https://${id}.test/v1`,
  models,
  apiKey,
  timeoutMs: 1000,
});

type Reply = {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
};

/** A made-up provider: answers by "host model" from a script. */
const fakeFetch = (script: Record<string, Reply | (() => Reply)>) => {
  const calls: string[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const host = new URL(url).hostname.split(".")[0];
    const { model } = JSON.parse(String(init.body));
    const key = `${host} ${model}`;
    calls.push(key);
    const entry = script[key] ?? { status: 500, body: "boom" };
    const reply = typeof entry === "function" ? entry() : entry;
    const status = reply.status ?? 200;
    const body =
      typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body);
    return new Response(body, { status, headers: reply.headers });
  }) as unknown as typeof fetch;
  return { impl, calls };
};

const answer = (text: string) => ({
  body: { choices: [{ message: { content: text } }] },
});
const msgs = [{ role: "user" as const, content: "hi" }];
const t0 = new Date("2026-12-28T12:00:00Z");
const clock = (date: Date) => () => date;

test("limit with Retry-After: pause as told, next model answers", async () => {
  const store = memoryStore();
  const { impl, calls } = fakeFetch({
    "groq a": { status: 429, headers: { "retry-after": "120" } },
    "groq b": answer("Hello!"),
  });
  const result = await askAi({
    messages: msgs,
    providers: [P("groq", ["a", "b"])],
    store,
    fetchImpl: impl,
    now: clock(t0),
  });
  assert.deepEqual(result, {
    ok: true,
    text: "Hello!",
    provider: "groq",
    model: "b",
  });
  assert.deepEqual(calls, ["groq a", "groq b"]);
  const pause = store.data.get("groq:a")!;
  assert.equal(pause.kind, "limit");
  assert.equal(pause.until.getTime(), t0.getTime() + 120_000);
});

test("limit without Retry-After: 1, 4, 16 minutes, at most 6 hours", async () => {
  assert.equal(limitPause(0), 60_000);
  assert.equal(limitPause(1), 4 * 60_000);
  assert.equal(limitPause(2), 16 * 60_000);
  assert.equal(limitPause(9), 6 * 3600_000);
  assert.equal(
    parseRetryAfter("Mon, 28 Dec 2026 12:30:00 GMT", t0)?.toISOString(),
    "2026-12-28T12:30:00.000Z"
  );

  const store = memoryStore();
  const { impl } = fakeFetch({
    "groq a": { status: 429 },
    "gem x": answer("ok"),
  });
  const providers = [P("groq", ["a"]), P("gem", ["x"])];
  await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(t0),
  });
  assert.equal(
    store.data.get("groq:a")!.until.getTime(),
    t0.getTime() + 60_000
  );
  // after the pause: limit again → 4 minutes
  const t1 = new Date(t0.getTime() + 61_000);
  await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(t1),
  });
  const pause = store.data.get("groq:a")!;
  assert.equal(pause.until.getTime(), t1.getTime() + 4 * 60_000);
  assert.equal(pause.strikes, 2);
});

test("back after the pause, success clears it", async () => {
  const store = memoryStore();
  let limited = true;
  const { impl, calls } = fakeFetch({
    "groq a": () => (limited ? { status: 429 } : answer("back")),
    "gem x": answer("other"),
  });
  const providers = [P("groq", ["a"]), P("gem", ["x"])];
  await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(t0),
  });
  // still paused: groq is not even asked
  calls.length = 0;
  const during = await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(new Date(t0.getTime() + 30_000)),
  });
  assert.deepEqual(calls, ["gem x"]);
  assert.equal(during.ok && during.provider, "gem");
  limited = false;
  const after = await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(new Date(t0.getTime() + 61_000)),
  });
  assert.equal(after.ok && after.text, "back");
  assert.equal(store.data.has("groq:a"), false);
});

test("wrong key, 403, empty answer: shown as reasons, next one tried", async () => {
  const store = memoryStore();
  const { impl } = fakeFetch({
    "a m": { status: 401, body: "bad" },
    "b m": { status: 400, body: '{"error":"API key not valid"}' },
    "c m": { status: 403, body: "region" },
    "d m": answer("<think>hmm</think>   "),
  });
  const result = await askAi({
    messages: msgs,
    providers: ["a", "b", "c", "d"].map((id) => P(id, ["m"])),
    store,
    fetchImpl: impl,
    now: clock(t0),
  });
  assert.equal(result.ok, false);
  assert.ok(!result.ok && result.kind === "failed");
  if (!result.ok && result.kind === "failed")
    assert.deepEqual(
      result.reasons.map((r) => r.kind),
      ["key", "key", "denied", "error"]
    );
  // errors pause one minute
  assert.equal(store.data.get("d:m")!.until.getTime(), t0.getTime() + 60_000);
  assert.equal(stripThinking("<think>x</think>Hi"), "Hi");
});

test("all limits reached: the earliest time comes back", async () => {
  const store = memoryStore();
  const { impl } = fakeFetch({
    "a m": { status: 429, headers: { "retry-after": "600" } },
    "b m": { status: 402 },
  });
  const result = await askAi({
    messages: msgs,
    providers: [P("a", ["m"]), P("b", ["m"])],
    store,
    fetchImpl: impl,
    now: clock(t0),
  });
  assert.deepEqual(result, {
    ok: false,
    kind: "limits",
    until: new Date(t0.getTime() + 60_000),
  });
  const status = await providerStatus(
    [P("a", ["m"]), P("b", ["m"]), P("c", ["m"])],
    store,
    t0
  );
  assert.deepEqual(
    status.map((s) => s.state),
    ["limit", "limit", "ready"]
  );
});

test("local model as last resort; no key needed", async () => {
  const providers = configuredProviders({
    REQUESTY_API_KEY: "g",
    OLLAMA_URL: "http://host.docker.internal:11434/v1",
    OLLAMA_MODEL: "llama3.2",
    ZAI_MODELS: "x",
  });
  assert.deepEqual(
    providers.map((p) => p.id),
    ["requesty", "ollama"]
  );
  assert.equal(providers.at(-1)!.apiKey, "");
  assert.equal(providers.at(-1)!.timeoutMs, 300_000);
  assert.deepEqual(configuredProviders({}), []);

  // old keys alone switch nothing on
  const oldKeys = {
    GROQ_API_KEY: "1",
    CEREBRAS_API_KEY: "2",
    GEMINI_API_KEY: "3",
    MISTRAL_API_KEY: "4",
    OPENROUTER_API_KEY: "5",
    NVIDIA_API_KEY: "6",
    CLOUDFLARE_API_TOKEN: "7",
    COHERE_API_KEY: "8",
  };
  assert.deepEqual(configuredProviders(oldKeys), []);

  // new ones in order, then those without an account, then chosen old ones
  const all = configuredProviders({
    ...oldKeys,
    AI_OLD_PROVIDERS: "gemini, groq, cloudflare",
    AI_KEYLESS: "ovh,kilo",
    AXFORGE_API_KEY: "9",
    VERCEL_AI_API_KEY: "8",
    RUNCRATE_API_KEY: "7",
    ORCAROUTER_API_KEY: "6",
    AGNES_API_KEY: "5",
    SEALION_API_KEY: "4",
    AIHUBMIX_API_KEY: "3",
    ZAI_API_KEY: "2",
    REQUESTY_API_KEY: "1",
  });
  assert.deepEqual(
    all.map((p) => p.id),
    [
      "requesty",
      "zai",
      "aihubmix",
      "sealion",
      "agnes",
      "orcarouter",
      "runcrate",
      "vercel",
      "axforge",
      "kilo",
      "ovh",
      "groq",
      "gemini",
    ]
  );
  assert.equal(all.find((p) => p.id === "ovh")!.apiKey, "");
  // names without "-free" would cost money there
  for (const id of ["aihubmix", "orcarouter"])
    assert.ok(
      all.find((p) => p.id === id)!.models.every((m) => m.endsWith("-free"))
    );
  const cf = configuredProviders({
    AI_OLD_PROVIDERS: "cloudflare",
    CLOUDFLARE_API_TOKEN: "7",
    CLOUDFLARE_ACCOUNT_ID: "abc123",
  });
  assert.equal(
    cf[0].baseUrl,
    "https://api.cloudflare.com/client/v4/accounts/abc123/ai/v1"
  );

  const store = memoryStore();
  let auth: string | null = "unset";
  const impl = (async (url: string, init: RequestInit) => {
    if (url.includes("requesty")) return new Response("", { status: 429 });
    auth = new Headers(init.headers).get("authorization");
    return new Response(
      JSON.stringify({ choices: [{ message: { content: "local" } }] })
    );
  }) as unknown as typeof fetch;
  const result = await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
  });
  assert.equal(result.ok && result.provider, "Ollama");
  assert.equal(auth, null);
});

test("retry (Nochmal): at once after a failure, never past a limit", async () => {
  const store = memoryStore();
  let broken = true;
  const { impl, calls } = fakeFetch({
    "a m": () => (broken ? { status: 500 } : answer("fixed")),
    "b m": { status: 429 },
  });
  const providers = [P("a", ["m"]), P("b", ["m"])];
  await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(t0),
  });
  broken = false;
  calls.length = 0;
  const later = new Date(t0.getTime() + 5_000);
  const normal = await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(later),
  });
  assert.equal(normal.ok, false); // both still paused
  assert.deepEqual(calls, []);
  const forced = await askAi({
    messages: msgs,
    providers,
    store,
    fetchImpl: impl,
    now: clock(later),
    force: true,
  });
  assert.equal(forced.ok && forced.text, "fixed");
  assert.deepEqual(calls, ["a m"]); // b (limit) was not asked
});

test("wrong key: the other models of this provider are skipped", async () => {
  const store = memoryStore();
  const { impl, calls } = fakeFetch({
    "a m": { status: 401 },
    "b m": answer("ok"),
  });
  const providers = [P("a", ["m", "n"]), P("b", ["m"])];
  const ask = (at: Date) =>
    askAi({
      messages: msgs,
      providers,
      store,
      fetchImpl: impl,
      now: clock(at),
    });
  await ask(t0);
  assert.deepEqual(calls, ["a m", "b m"]);
  assert.equal(store.data.get("a:n")!.kind, "key");
});

test("repeated errors: 1, 4, then 15 minutes", async () => {
  const store = memoryStore();
  const { impl } = fakeFetch({ "b m": answer("ok") });
  const providers = [P("a", ["m"]), P("b", ["m"])];
  let at = t0;
  for (const minutes of [1, 4, 15, 15]) {
    await askAi({
      messages: msgs,
      providers,
      store,
      fetchImpl: impl,
      now: clock(at),
    });
    const { until } = store.data.get("a:m")!;
    assert.equal(until.getTime(), at.getTime() + minutes * 60_000);
    at = new Date(until.getTime() + 1);
  }
});

test("extra fields go along, but never replace the model", async () => {
  let sent: Record<string, unknown> = {};
  const impl = (async (_url: string, init: RequestInit) => {
    sent = JSON.parse(String(init.body));
    return new Response(JSON.stringify(answer("ok").body));
  }) as unknown as typeof fetch;
  await askAi({
    messages: msgs,
    providers: configuredProviders({ ZAI_API_KEY: "k" }),
    store: memoryStore(),
    fetchImpl: impl,
  });
  assert.deepEqual(sent.thinking, { type: "disabled" });
  assert.equal(sent.model, "glm-4.7-flash");
});

test("context: system prompt, empty history, only the last 8000 characters", () => {
  const empty = buildContext([], "talk", "fa");
  assert.equal(empty.length, 1);
  assert.equal(empty[0].role, "system");
  assert.match(systemPrompt("correct", "de"), /German/);
  assert.match(systemPrompt("talk", "fa"), /Persian/);

  const long = Array.from({ length: 20 }, (_, i) => ({
    role: (i % 2 ? "assistant" : "user") as "user" | "assistant",
    content: `${i}`.padEnd(1000, "x"),
  }));
  const ctx = buildContext(long, "ask", "de");
  const chars = ctx.slice(1).reduce((n, m) => n + m.content.length, 0);
  assert.ok(chars <= 8000);
  assert.equal(ctx[1].role, "user");
  assert.equal(ctx.at(-1)!.content.startsWith("19"), true);
});

test("only **bold** is formatted", () => {
  assert.deepEqual(boldParts("a **b** <i>c</i>"), [
    { text: "a ", bold: false },
    { text: "b", bold: true },
    { text: " <i>c</i>", bold: false },
  ]);
});

test("no providers: nothing is sent", async () => {
  const result = await askAi({
    messages: msgs,
    providers: [],
    store: memoryStore(),
  });
  assert.deepEqual(result, { ok: false, kind: "none" });
});

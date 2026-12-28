import type { Provider } from "./router";

/**
 * Providers in order of preference, from environment variables only (never
 * NEXT_PUBLIC_…, so keys stay on the server). Model names change often:
 * override them with GROQ_MODELS, GEMINI_MODELS, … (comma separated).
 */
const DEFAULTS = [
  {
    id: "groq",
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    models: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"],
    keyVar: "GROQ_API_KEY",
    modelsVar: "GROQ_MODELS",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    models: ["gemini-flash-latest", "gemini-3.5-flash-lite"],
    keyVar: "GEMINI_API_KEY",
    modelsVar: "GEMINI_MODELS",
  },
  {
    id: "mistral",
    name: "Mistral",
    baseUrl: "https://api.mistral.ai/v1",
    models: ["mistral-small-latest"],
    keyVar: "MISTRAL_API_KEY",
    modelsVar: "MISTRAL_MODELS",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    models: ["openrouter/free"],
    keyVar: "OPENROUTER_API_KEY",
    modelsVar: "OPENROUTER_MODELS",
  },
] as const;

const CLOUD_TIMEOUT = 45_000;
const LOCAL_TIMEOUT = 300_000;

const list = (value: string | undefined) =>
  value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const configuredProviders = (
  env: Record<string, string | undefined> = process.env
): Provider[] => {
  const providers: Provider[] = DEFAULTS.filter((p) =>
    env[p.keyVar]?.trim()
  ).map((p) => ({
    id: p.id,
    name: p.name,
    baseUrl: p.baseUrl,
    models: list(env[p.modelsVar])?.length
      ? list(env[p.modelsVar])!
      : [...p.models],
    apiKey: env[p.keyVar]!.trim(),
    timeoutMs: CLOUD_TIMEOUT,
  }));

  // local model as the last resort, no key
  const ollamaUrl = env.OLLAMA_URL?.trim();
  const ollamaModels = list(env.OLLAMA_MODEL);
  if (ollamaUrl && ollamaModels?.length)
    providers.push({
      id: "ollama",
      name: "Ollama",
      baseUrl: ollamaUrl,
      models: ollamaModels,
      apiKey: "",
      timeoutMs: LOCAL_TIMEOUT,
    });

  return providers;
};

/** Longest wait for one answer: every model once, plus a margin. */
export const longestAnswerMs = (providers: Provider[]) =>
  providers.reduce((sum, p) => sum + p.timeoutMs * p.models.length, 0) + 60_000;

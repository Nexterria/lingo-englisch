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
    id: "cerebras",
    name: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    models: ["gpt-oss-120b", "qwen-3.8-27b"],
    keyVar: "CEREBRAS_API_KEY",
    modelsVar: "CEREBRAS_MODELS",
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
  {
    id: "nvidia",
    name: "NVIDIA",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    models: [
      "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      "nvidia/nemotron-3.5-lightning-30b-a3b",
    ],
    keyVar: "NVIDIA_API_KEY",
    modelsVar: "NVIDIA_MODELS",
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    // {account} comes from CLOUDFLARE_ACCOUNT_ID
    baseUrl: "https://api.cloudflare.com/client/v4/accounts/{account}/ai/v1",
    models: ["@cf/google/gemma-4-26b-a4b-it"],
    keyVar: "CLOUDFLARE_API_TOKEN",
    modelsVar: "CLOUDFLARE_MODELS",
  },
  {
    // trial key: about 1000 calls a month, so it comes last
    id: "cohere",
    name: "Cohere",
    baseUrl: "https://api.cohere.ai/compatibility/v1",
    models: ["command-a-plus-05-2026"],
    keyVar: "COHERE_API_KEY",
    modelsVar: "COHERE_MODELS",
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
  const account = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const providers: Provider[] = DEFAULTS.filter(
    (p) => env[p.keyVar]?.trim() && (p.id !== "cloudflare" || account)
  ).map((p) => ({
    id: p.id,
    name: p.name,
    baseUrl: p.baseUrl.replace("{account}", encodeURIComponent(account ?? "")),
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

/** For short checks while the learner waits: the first three, 10 s each. */
export const quickProviders = () =>
  configuredProviders()
    .filter((p) => p.id !== "ollama")
    .slice(0, 3)
    .map((p) => ({ ...p, models: p.models.slice(0, 2), timeoutMs: 10_000 }));

/** Longest wait for one answer: every model once, plus a margin. */
export const longestAnswerMs = (providers: Provider[]) =>
  providers.reduce((sum, p) => sum + p.timeoutMs * p.models.length, 0) + 60_000;

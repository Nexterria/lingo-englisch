import type { Provider } from "./router";

type Entry = {
  id: string;
  name: string;
  baseUrl: string;
  models: string[];
  keyVar: string;
  modelsVar: string;
  extraBody?: Record<string, unknown>;
};

/**
 * Providers in order of preference, from environment variables only (never
 * NEXT_PUBLIC_…, so keys stay on the server). Model names change often:
 * override them with REQUESTY_MODELS, ZAI_MODELS, … (comma separated).
 * Limits and sources: docs/KI_ANBIETER.md
 */
const DEFAULTS: Entry[] = [
  {
    id: "requesty",
    name: "Requesty",
    baseUrl: "https://router.requesty.ai/v1",
    models: [
      "google/gemma-4-31b-it",
      "nvidia/nemotron-3-ultra-550b-a55b",
      "nvidia/nemotron-3.5-lightning-30b-a3b",
    ],
    keyVar: "REQUESTY_API_KEY",
    modelsVar: "REQUESTY_MODELS",
  },
  {
    id: "zai",
    name: "Z.ai",
    baseUrl: "https://api.z.ai/api/paas/v4",
    models: ["glm-4.7-flash"],
    keyVar: "ZAI_API_KEY",
    modelsVar: "ZAI_MODELS",
    // answers at once instead of using up the tokens for thinking
    extraBody: { thinking: { type: "disabled" } },
  },
  {
    // only names ending in "-free" cost nothing
    id: "aihubmix",
    name: "AIHubMix",
    baseUrl: "https://aihubmix.com/v1",
    models: ["glm-5.3-free", "gemma-4-31b-it-free", "glm-4.7-flash-free"],
    keyVar: "AIHUBMIX_API_KEY",
    modelsVar: "AIHUBMIX_MODELS",
  },
  {
    id: "sealion",
    name: "SEA-LION",
    baseUrl: "https://api.sea-lion.ai/v1",
    models: ["aisingapore/Qwen-SEA-LION-v5-27B"],
    keyVar: "SEALION_API_KEY",
    modelsVar: "SEALION_MODELS",
    extraBody: { chat_template_kwargs: { enable_thinking: false } },
  },
  {
    id: "agnes",
    name: "Agnes AI",
    baseUrl: "https://apihub.agnes-ai.com/v1",
    models: ["agnes-3.0-flash"],
    keyVar: "AGNES_API_KEY",
    modelsVar: "AGNES_MODELS",
  },
  {
    // only names ending in "-free" cost nothing
    id: "orcarouter",
    name: "OrcaRouter",
    baseUrl: "https://api.orcarouter.ai/v1",
    models: [
      "z-ai/glm-5.3-flash-free",
      "deepseek/deepseek-v4.1-flash-1214-free",
    ],
    keyVar: "ORCAROUTER_API_KEY",
    modelsVar: "ORCAROUTER_MODELS",
  },
  {
    id: "runcrate",
    name: "Runcrate",
    baseUrl: "https://api.runcrate.ai/v1",
    models: ["openai/gpt-oss-120b", "Qwen/Qwen3.8-Flash"],
    keyVar: "RUNCRATE_API_KEY",
    modelsVar: "RUNCRATE_MODELS",
  },
  {
    // $5 a month; asks for a card once
    id: "vercel",
    name: "Vercel",
    baseUrl: "https://ai-gateway.vercel.sh/v1",
    models: ["google/gemini-2.5-flash", "openai/gpt-oss-120b"],
    keyVar: "VERCEL_AI_API_KEY",
    modelsVar: "VERCEL_AI_MODELS",
  },
  {
    // 3 million tokens in 30 days; asks for a card once
    id: "axforge",
    name: "AxForge",
    baseUrl: "https://api.axforge.ai/v1",
    models: ["qwen3.8-27b", "glm-5.3-flash"],
    keyVar: "AXFORGE_API_KEY",
    modelsVar: "AXFORGE_MODELS",
  },
];

/**
 * Work without an account. Switched on by name (AI_KEYLESS=kilo,ovh), so
 * that nothing is ever sent anywhere before the user has decided that.
 * They never get a key: with one, OVHcloud would charge for the answers.
 */
const KEYLESS: Omit<Entry, "keyVar">[] = [
  {
    id: "kilo",
    name: "Kilo",
    baseUrl: "https://ai-gateway.kilo.ai/api/v1",
    // the first one always picks from the current free models
    models: [
      "kilo-auto/free",
      "upstage/solar-mini-4-5-free",
      "nvidia/nemotron-3.5-super-vl:free",
    ],
    modelsVar: "KILO_MODELS",
  },
  {
    // 2 requests a minute for each model, so several models help
    id: "ovh",
    name: "OVHcloud",
    baseUrl: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
    models: ["Qwen3.8-27B", "gpt-oss-120b", "gpt-oss-20b"],
    modelsVar: "OVH_MODELS",
  },
];

/**
 * The first generation. Switched off, even when their keys are still set:
 * their free plans shrank or need a card now. AI_OLD_PROVIDERS=groq,gemini
 * brings single ones back, behind the new ones.
 */
const OLD: Entry[] = [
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
];

const CLOUD_TIMEOUT = 30_000;
const LOCAL_TIMEOUT = 300_000;

const list = (value: string | undefined) =>
  value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean) ?? [];

export const configuredProviders = (
  env: Record<string, string | undefined> = process.env
): Provider[] => {
  const account = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const toProvider = (p: Omit<Entry, "keyVar">, apiKey: string): Provider => {
    const own = list(env[p.modelsVar]);
    return {
      id: p.id,
      name: p.name,
      baseUrl: p.baseUrl.replace(
        "{account}",
        encodeURIComponent(account ?? "")
      ),
      models: own.length ? own : [...p.models],
      apiKey,
      timeoutMs: CLOUD_TIMEOUT,
      ...(p.extraBody ? { extraBody: p.extraBody } : {}),
    };
  };
  const withKey = (entries: Entry[]) =>
    entries.flatMap((p) => {
      const key = env[p.keyVar]?.trim();
      return key ? [toProvider(p, key)] : [];
    });

  const keyless = list(env.AI_KEYLESS);
  const old = list(env.AI_OLD_PROVIDERS);
  const providers: Provider[] = [
    ...withKey(DEFAULTS),
    ...KEYLESS.filter((p) => keyless.includes(p.id)).map((p) =>
      toProvider(p, "")
    ),
    ...withKey(
      OLD.filter(
        (p) => old.includes(p.id) && (p.id !== "cloudflare" || account)
      )
    ),
  ];

  // local model as the last resort, no key
  const ollamaUrl = env.OLLAMA_URL?.trim();
  const ollamaModels = list(env.OLLAMA_MODEL);
  if (ollamaUrl && ollamaModels.length)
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

/**
 * Asks every model of every configured AI provider one short question and
 * shows who answers. Sends nothing personal, prints no keys.
 *   pnpm ai:check
 *   docker compose --env-file .env.docker run --rm --build --entrypoint pnpm sentences ai:check
 */
import "dotenv/config";

import { configuredProviders } from "../lib/ai/providers";
import { askAi, memoryStore, type Provider } from "../lib/ai/router";

const main = async () => {
  const providers = configuredProviders();
  if (providers.length === 0) {
    console.log("No AI provider set. See docs/KI_ANBIETER.md");
    return;
  }
  // providers side by side, the models of one provider one after another
  const check = async (provider: Provider) => {
    let answered = false;
    for (const model of provider.models) {
      const start = Date.now();
      const result = await askAi({
        messages: [
          {
            role: "user",
            content:
              "Translate into Persian, only the translation: Good morning!",
          },
        ],
        providers: [{ ...provider, models: [model] }],
        store: memoryStore(),
      });
      const seconds = ((Date.now() - start) / 1000).toFixed(1);
      const detail = result.ok
        ? result.text.replace(/\s+/g, " ").slice(0, 60)
        : result.kind === "failed"
          ? result.reasons.map((r) => `${r.kind}, ${r.detail}`).join("; ")
          : "limit reached or no free quota";
      console.log(
        `${result.ok ? "OK    " : "FAILED"} ${provider.name} (${model}) ${seconds} s: ${detail}`
      );
      answered ||= result.ok;
    }
    return answered;
  };
  const answers = await Promise.all(providers.map(check));
  const working = answers.filter(Boolean).length;
  console.log(`\n${working} of ${providers.length} providers answer.`);
};

void main();

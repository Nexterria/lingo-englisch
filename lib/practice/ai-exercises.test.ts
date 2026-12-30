import assert from "node:assert/strict";
import test from "node:test";

import { readAiExercises } from "@/lib/ai/exercises";
import { buildContext, CHAT_MODES, systemPrompt } from "@/lib/ai/prompts";

test("AI exercises: only complete ones pass the check", () => {
  const good = { sentence: "She ___ tea.", options: ["drinks", "drink", "drinking"], answer: "drinks", explanation: "…" };
  const text = "Here:\n```json\n" + JSON.stringify([
    good,
    good,
    { ...good, sentence: "No gap here." },
    { ...good, sentence: "He ___ milk.", answer: "eats" },
    { ...good, sentence: "They ___ milk.", options: ["drink", "drink", "x"] },
    null,
  ]) + "\n```";
  assert.deepEqual(readAiExercises(text), [good]);
  assert.deepEqual(readAiExercises("sorry"), []);
});

test("every chat mode has a prompt; the summary is only added when given", () => {
  for (const mode of CHAT_MODES) assert.ok(systemPrompt(mode, "de").length > 80, mode);
  assert.ok(!systemPrompt("tutor", "de").includes("About the learner"));
  const [system] = buildContext([{ role: "user", content: "hi" }], "tutor", "de", 8000, "CEFR level A1.");
  assert.ok(system.content.includes("About the learner: CEFR level A1."));
});

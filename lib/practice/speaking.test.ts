import assert from "node:assert/strict";
import { test } from "node:test";

import { answerPrompt, readAnswerCheck, readVerdict } from "../ai/judge";
import { audioExtension, spokenPart, transcribe } from "../ai/speech";
import { situationById, understand } from "./situations";

test("speech: file names for Safari and Chrome, nothing else", () => {
  assert.equal(audioExtension("audio/mp4"), "m4a");
  assert.equal(audioExtension("audio/webm;codecs=opus"), "webm");
  assert.equal(audioExtension("text/html"), null);
});

test("speech: words invented for silence are left out", () => {
  const part = (text: string, avg_logprob: number) =>
    spokenPart({ text, segments: [{ avg_logprob }] });
  assert.equal(part(" Thank you.", -0.29), "");
  assert.equal(part(" .", -0.56), "");
  assert.equal(part(" Thank you.", -0.09), "Thank you.");
  assert.equal(part(" A tea.", -0.4), "A tea.");
});

test("speech: second model when the first fails, limit is reported", async () => {
  const models: unknown[] = [];
  const answer = (status: number) =>
    (async (_url: unknown, init: RequestInit) => {
      models.push((init.body as FormData).get("model"));
      return models.length === 1 || status !== 200
        ? new Response("", { status: 429 })
        : Response.json({ text: "Hello." });
    }) as typeof fetch;
  const audio = new Blob(["x"], { type: "audio/mp4" });
  assert.deepEqual(await transcribe(audio, "k", answer(200)), { ok: true, text: "Hello." });
  assert.equal(new Set(models).size, 2);
  assert.deepEqual(await transcribe(audio, "k", answer(429)), { ok: false, kind: "limit" });
});

test("judge: only valid answers of the AI are used", () => {
  assert.deepEqual(readVerdict('```json\n{"rating":"almost","tip":"Gut"}\n```'), {
    rating: "almost",
    tip: "Gut",
  });
  assert.equal(readVerdict('{"rating":"perfect"}'), null);
  assert.equal(readAnswerCheck('{"option":0,"better":"","why":"ok"}', 3)?.branch, 0);
  assert.equal(readAnswerCheck('{"option":null,"why":"no"}', 3)?.branch, null);
  assert.equal(readAnswerCheck('{"option":7}', 3), null);
  assert.equal(readAnswerCheck("sorry", 3), null);
});

test("situations: espresso is a coffee, listed wrong answers stay wrong", () => {
  const { start } = situationById("cafe")!.steps;
  assert.equal(understand(start, "I would like an espresso")?.branch.next, "milk");
  assert.equal(understand(start, "Where is the coffee?"), null);
  assert.match(answerPrompt(start, "x", "de")[1].content, /"number":2/);
});

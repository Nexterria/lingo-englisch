import type { Mission } from "../missions";
import type { MissionMessage } from "@/db/schema";
import { usableMistake } from "../word-review";
import { parseJson } from "./json";
import type { ChatTurn } from "./router";

const LANGUAGE = { fa: "Persian (Farsi)", de: "German" } as const;

export const MAX_MISSION_CHARS = 300;

export const missionPrompt = (
  mission: Mission,
  messages: MissionMessage[],
  goalsDone: number[],
  ui: "fa" | "de"
): ChatTurn[] => {
  const goals = mission.goals
    .map(
      (g, i) =>
        `${i}: the learner ${g.en}${goalsDone.includes(i) ? " (already reached)" : ""}`
    )
    .join("\n");
  const system = `This is a role play to practise English. You play ${mission.role}. The learner is at level ${mission.level} and plays the other person.
Stay in your role. Reply in English only, one or two short sentences with words of level ${mission.level}, and usually end with a question that helps the learner to go on. If the learner writes in another language, say in your role that you only speak English.
Goals:
${goals}
Answer with this JSON object and nothing else:
{"reply": "your next line in English", "translation": "your line in ${LANGUAGE[ui]}", "goals_done": [numbers of the goals the learner has clearly reached in English so far], "fix": null}
If the learner's LAST message has a real mistake in grammar or word choice, set "fix" to {"wrong": "the learner's sentence with the mistake", "right": "the corrected sentence", "why": "one short reason in ${LANGUAGE[ui]}"}. Ignore missing capitals, commas and full stops, and short answers that are normal when speaking.`;
  return [
    { role: "system", content: system },
    // providers want the learner to speak first
    { role: "user", content: "(The scene starts.)" },
    ...messages.slice(-16).map((m) => ({
      role: m.role === "ai" ? ("assistant" as const) : ("user" as const),
      content: m.role === "ai" ? JSON.stringify({ reply: m.text }) : m.text,
    })),
  ];
};

const LATIN = /[A-Za-z]/;
const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/** What the model wrote, checked; null if it is unusable (ask again). */
export const readMissionReply = (answer: string, goalCount: number) => {
  const data = parseJson<Record<string, unknown>>(answer);
  if (!data || Array.isArray(data)) return null;
  const reply = text(data.reply, 600);
  if (!LATIN.test(reply)) return null;
  const goals = Array.isArray(data.goals_done)
    ? [...new Set(data.goals_done.map(Number))].filter(
        (n) => Number.isInteger(n) && n >= 0 && n < goalCount
      )
    : [];
  const raw = data.fix as Record<string, unknown> | null | undefined;
  const fix =
    raw && usableMistake(raw.wrong, raw.right)
      ? {
          wrong: text(raw.wrong, 200),
          right: text(raw.right, 200),
          why: text(raw.why, 300),
        }
      : undefined;
  return { reply, hint: text(data.translation, 600) || undefined, goals, fix };
};

import type { ChatTurn } from "./router";

export const CHAT_MODES = ["talk", "correct", "translate", "ask"] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

export const isChatMode = (value: string): value is ChatMode =>
  (CHAT_MODES as readonly string[]).includes(value);

export const MAX_MESSAGE_CHARS = 6000;
export const CONTEXT_CHARS = 8000;
export const MAX_STORED_MESSAGES = 200;

const LANGUAGE = { fa: "Persian (Farsi)", de: "German" } as const;

export const systemPrompt = (mode: ChatMode, ui: "fa" | "de") => {
  const lang = LANGUAGE[ui];
  const base = {
    talk: `You are a friendly English teacher. Use simple, natural English adapted to the learner's level. If the learner makes mistakes, first give the corrected sentence with a short explanation in ${lang}, then a short English reply that ends with a question.`,
    correct: `First write only the corrected English text. Then list the most important mistakes briefly in ${lang}. If everything is correct, say so.`,
    translate: `Translate ${lang} into English, and any other language into ${lang}. First write only the translation, then at most three useful phrases from it.`,
    ask: "You are a helpful assistant. Answer clearly and briefly in the language of the message.",
  }[mode];
  return `${base}\nWrite plain text without tables or headings. Important words may be **bold**.`;
};

/**
 * The conversation for the provider: the system prompt and only the last
 * ~8000 characters of the chat, nothing else from the app.
 */
export const buildContext = (
  history: { role: "user" | "assistant"; content: string }[],
  mode: ChatMode,
  ui: "fa" | "de",
  budget = CONTEXT_CHARS
): ChatTurn[] => {
  const turns: ChatTurn[] = [];
  let used = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const turn = history[i];
    if (!turn.content.trim()) continue;
    if (used + turn.content.length > budget && turns.length > 0) break;
    turns.unshift({ role: turn.role, content: turn.content.slice(-budget) });
    used += turn.content.length;
  }
  // a conversation starts with the learner, not with an old answer
  while (turns[0]?.role === "assistant") turns.shift();
  return [{ role: "system", content: systemPrompt(mode, ui) }, ...turns];
};

/** Only **bold** is formatted; everything else stays plain text. */
export const boldParts = (text: string) =>
  text
    .split(/\*\*([^*\n]+?)\*\*/g)
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((part) => part.text);

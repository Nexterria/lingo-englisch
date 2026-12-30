import type { ChatTurn } from "./router";

export const CHAT_MODES = [
  "talk",
  "tutor",
  "writing",
  "speaking",
  "grammar",
  "correct",
  "translate",
  "ask",
] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

export const isChatMode = (value: string): value is ChatMode =>
  (CHAT_MODES as readonly string[]).includes(value);

export const MAX_MESSAGE_CHARS = 6000;
export const CONTEXT_CHARS = 8000;
export const MAX_STORED_MESSAGES = 200;

const LANGUAGE = { fa: "Persian (Farsi)", de: "German" } as const;

export const systemPrompt = (
  mode: ChatMode,
  ui: "fa" | "de",
  learner = ""
) => {
  const lang = LANGUAGE[ui];
  const base = {
    talk: `You are a friendly English teacher. Use simple, natural English adapted to the learner's level. If an English sentence of the learner has mistakes, first give the corrected sentence with a short explanation in ${lang}, then a short English reply that ends with a question. If the learner writes in ${lang} or another language, that is not a mistake: do not correct it, show how to say it in English and then go on in English. Write every explanation in ${lang}, never in English.`,
    correct: `First write only the corrected English text. Then list the most important mistakes briefly in ${lang}, never in English. If everything is correct, say so in ${lang}. If the text is not English, translate it into English instead.`,
    translate: `Translate ${lang} into English, and any other language into ${lang}. First write only the translation, then at most three useful phrases from it.`,
    ask: "You are a helpful assistant. Answer clearly and briefly in the language of the message.",
    tutor: `You are the learner's personal English tutor. Use the facts about the learner below. Explain one weak topic at a time in ${lang}, simply and with two short English examples, then give one small exercise and wait for the answer. Say honestly when you do not know something about the learner.`,
    writing: `You are a writing coach. First write the corrected English text. Then explain each mistake in one short line in ${lang}. Then show one or two more natural ways to say it. End with one sentence in ${lang} on how well the text fits the learner's level. Never invent a score.`,
    speaking: `You are a partner for speaking practice. The learner's messages come from speech recognition: ignore punctuation, capitals and words that were clearly misheard. Answer in one or two short spoken English sentences and end with a question. Only if there is a real grammar mistake, add one short line in ${lang} with the better sentence. You cannot hear the learner: never judge the pronunciation.`,
    grammar: `You explain English grammar in ${lang}. When the learner gives a sentence, explain why the rule applies in exactly this sentence, compare it with a similar form that is often confused, and give two short gap exercises. Give the answers only when asked.`,
  }[mode];
  const facts = learner ? `\nAbout the learner: ${learner}` : "";
  return `${base}${facts}\nWrite plain text without tables or headings. Important words may be **bold**.`;
};

/**
 * The conversation for the provider: the system prompt and only the last
 * ~8000 characters of the chat. `learner` is a short summary (level, some
 * known words, weak topics) for the modes that adapt to the learner.
 */
export const buildContext = (
  history: { role: "user" | "assistant"; content: string }[],
  mode: ChatMode,
  ui: "fa" | "de",
  budget = CONTEXT_CHARS,
  learner = ""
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
  return [{ role: "system", content: systemPrompt(mode, ui, learner) }, ...turns];
};

/** Only **bold** is formatted; everything else stays plain text. */
export const boldParts = (text: string) =>
  text
    .split(/\*\*([^*\n]+?)\*\*/g)
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((part) => part.text);

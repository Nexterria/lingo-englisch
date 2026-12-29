/** Which English text is read aloud: whole sentences, not single words. */

const GAP_QUESTION = /^Fülle die Lücke: /;

/** Tiles have no full stop or question mark; the voice needs it. */
const withEnd = (sentence: string, persian: string) =>
  /[.!?]$/.test(sentence)
    ? sentence
    : `${sentence}${/[؟?]$/.test(persian.trim()) ? "?" : "."}`;

/**
 * The complete English sentence of an exercise (gap filled in), or null if
 * the exercise is about a single word. `answer` may list several correct
 * answers ("a|b"); the first one is used.
 */
export const exerciseSentence = (row: {
  type: string;
  question: string;
  answer: string;
}) => {
  if (row.type === "ORDER") return withEnd(row.answer, row.question);
  if (row.type === "TRANSLATE")
    return /[A-Za-z]/.test(row.question)
      ? row.question
      : withEnd(row.answer, row.question);
  if (row.type === "SELECT" && GAP_QUESTION.test(row.question))
    return row.question
      .replace(GAP_QUESTION, "")
      .replace(/\s*\(„.*$/, "") // hint: („big“, بزرگ)
      .replace("___", row.answer.split("|")[0]);
  return null;
};

/**
 * The English parts of a chat message, ready to be read aloud: without
 * Persian text, **bold** marks, list numbers and brackets left over.
 */
export const englishText = (text: string) =>
  (text.replace(/\*\*/g, "").match(/[A-Za-z][^\u0600-\u06FF\n]*/g) ?? [])
    .map((part) => part.replace(/[\s([{«"“„:;,،=–—-]+$/, "").trim())
    .filter(Boolean)
    .map((part) => (/[.!?]["”)]?$/.test(part) ? part : `${part}.`))
    .join(" ");

/**
 * Browsers stop reading long texts after some seconds, so they get them
 * sentence by sentence.
 */
export const speechChunks = (text: string, max = 180) =>
  text.length <= max
    ? [text]
    : text.split(/(?<=[.!?])\s+/).filter((part) => /[A-Za-z0-9]/.test(part));

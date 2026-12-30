import { parseJson } from "./json";

export type AiExercise = {
  sentence: string;
  options: string[];
  answer: string;
  explanation: string;
};

/**
 * Automatic check of exercises written by the AI: one gap, three different
 * options, the answer among them, short English sentence. What does not fit
 * is thrown away. That does not make the rest "verified".
 */
export const readAiExercises = (text: string): AiExercise[] => {
  const list = parseJson<Partial<AiExercise>[]>(text);
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list
    .flatMap((x) => {
      const sentence = typeof x?.sentence === "string" ? x.sentence.trim() : "";
      const options = Array.isArray(x?.options)
        ? [...new Set(x.options.filter((o): o is string => typeof o === "string").map((o) => o.trim()))]
        : [];
      const answer = typeof x?.answer === "string" ? x.answer.trim() : "";
      const ok =
        sentence.split("___").length === 2 &&
        sentence.length <= 120 &&
        !/[^\x20-\x7E’]/.test(sentence) &&
        options.length === 3 &&
        options.every((o) => o && o.length <= 40) &&
        options.includes(answer) &&
        !seen.has(sentence);
      if (!ok) return [];
      seen.add(sentence);
      return [
        {
          sentence,
          options,
          answer,
          explanation:
            typeof x.explanation === "string" ? x.explanation.slice(0, 300) : "",
        },
      ];
    })
    .slice(0, 5);
};

import { normalizePersian } from "./validation";

type OptionLike = {
  text: string;
  correct: boolean;
  position: number;
};

export type ChallengeCheckInput = {
  type: string;
  question: string;
  options: OptionLike[];
};

type CheckContext = {
  knownEnglishWords: Set<string> | null;
  meaningByEnglish: Map<string, string>;
  isPluralWord?: (word: string) => boolean;
};

const CHOICE_TYPES = new Set(["SELECT", "ASSIST", "LISTEN"]);
const ENGLISH_ANSWER_TYPES = new Set(["SELECT", "LISTEN", "TYPE", "LISTEN_TYPE"]);

const normalizeForCompare = (text: string) =>
  text
    .toLowerCase()
    .replace(/[.,!?؟،؛:]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const shortMeaning = (meaning: string) =>
  normalizePersian(meaning.split(/[،,;؛(/]/)[0]?.trim() ?? "");

const PERSIAN_VERB_ENDING =
  /(کردن|شدن|بودن|داشتن|دادن|زدن|گرفتن|آوردن|بردن|نشستن|ایستادن|خوردن|نوشیدن)$/;

const likelyAdjectiveQuestion = (question: string) =>
  /this one is ___|it is the ___|komparativ|superlativ|than that one|of all/i.test(
    question
  );

const extractPersianHint = (question: string) => {
  const tail = question.match(/[،,]\s*([^)]+)\)\s*$/);
  return tail?.[1]?.trim() ?? null;
};

const IRREGULAR_PLURALS = new Set([
  "men",
  "women",
  "children",
  "people",
  "mice",
  "geese",
  "feet",
  "teeth",
  "lives",
  "wives",
  "knives",
  "leaves",
  "potatoes",
  "tomatoes",
  "heroes",
  "halves",
  "wolves",
  "shelves",
  "thieves",
  "loaves",
]);

const looksPluralEnglish = (word: string) => {
  if (!word) return false;
  if (IRREGULAR_PLURALS.has(word)) return true;
  if (/(ss|us|is)$/.test(word)) return false;
  if (word.endsWith("ies") || word.endsWith("ves")) return true;
  if (word.endsWith("s") && !word.endsWith("'s")) return true;
  return false;
};

const findAAnPlural = (
  sentence: string,
  isPluralWord?: (word: string) => boolean
) => {
  const words = sentence
    .toLowerCase()
    .replace(/[^a-z'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const violations: string[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    if (words[i] !== "a" && words[i] !== "an") continue;
    const noun = words[i + 1];
    if (!noun) continue;
    const plural = isPluralWord ? isPluralWord(noun) : looksPluralEnglish(noun);
    if (plural) violations.push(noun);
  }
  return violations;
};

const reconstructedCorrectSentence = (challenge: ChallengeCheckInput) => {
  if (challenge.type !== "ORDER" && challenge.type !== "TRANSLATE") return null;
  return challenge.options
    .filter((option) => option.correct)
    .sort((a, b) => a.position - b.position)
    .map((option) => option.text)
    .join(" ");
};

const ambiguousDistractor = (
  challenge: ChallengeCheckInput,
  meaningByEnglish: Map<string, string>
) => {
  if (!["SELECT", "LISTEN"].includes(challenge.type)) return false;
  const englishOnly = challenge.options.filter((option) =>
    /^[a-z][a-z' -]*$/i.test(option.text)
  );
  if (englishOnly.length < challenge.options.length) return false;

  const correctMeanings = new Set(
    englishOnly
      .filter((option) => option.correct)
      .map((option) => shortMeaning(meaningByEnglish.get(option.text.toLowerCase()) ?? ""))
      .filter(Boolean)
  );
  if (correctMeanings.size === 0) return false;

  return englishOnly
    .filter((option) => !option.correct)
    .some((option) =>
      correctMeanings.has(
        shortMeaning(meaningByEnglish.get(option.text.toLowerCase()) ?? "")
      )
    );
};

export const collectContentNotes = (
  challenge: ChallengeCheckInput,
  context: CheckContext
) => {
  const notes: string[] = [];
  const texts = challenge.options.map((option) => normalizeForCompare(option.text));

  if (challenge.type !== "ORDER" && challenge.type !== "TRANSLATE") {
    if (new Set(texts).size !== texts.length) notes.push("Antwortmöglichkeit doppelt");
  }

  if (CHOICE_TYPES.has(challenge.type) && !challenge.options.some((option) => !option.correct))
    notes.push("keine falsche Antwort");

  if (context.knownEnglishWords && ENGLISH_ANSWER_TYPES.has(challenge.type)) {
    for (const option of challenge.options) {
      if (!option.correct) continue;
      const word = option.text.toLowerCase();
      if (!/^[a-z]+$/.test(word)) continue;
      if (!context.knownEnglishWords.has(word))
        notes.push(`unbekanntes englisches Wort: ${option.text}`);
    }
  }

  const sentence = reconstructedCorrectSentence(challenge) ?? challenge.question;
  for (const noun of findAAnPlural(sentence, context.isPluralWord))
    notes.push(`Pluralwort nach a/an: ${noun}`);

  const faHint = extractPersianHint(challenge.question);
  if (
    faHint &&
    likelyAdjectiveQuestion(challenge.question) &&
    PERSIAN_VERB_ENDING.test(faHint)
  )
    notes.push("verbale Bedeutung in Adjektiv-Satz");

  if (ambiguousDistractor(challenge, context.meaningByEnglish))
    notes.push("Ablenker hat dieselbe persische Bedeutung wie die richtige Antwort");

  return [...new Set(notes)];
};

export const hasAAnPluralViolation = (sentence: string) =>
  findAAnPlural(sentence).length > 0;

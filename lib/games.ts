/** Small games with the learner's own words. Pure, so it can be tested. */
import { mainMeaning, shuffle, type QuizWord } from "./vocab-quiz";
import { pickWrong } from "./word-review";

export const GAMES = ["blitz", "duel", "boss"] as const;
export type Game = (typeof GAMES)[number];
export const isGame = (value: string): value is Game =>
  (GAMES as readonly string[]).includes(value);

export const MIN_WORDS = 8;
export const BOSS_MIN_WORDS = 5;
export const BLITZ_SECONDS = 60;
export const DUEL_TARGET = 8;
export const BOSS_HP = 10;
export const BOSS_HEARTS = 3;

export type GameQuestion = {
  wordId: number;
  english: string;
  meaning: string;
  audioUrl: string | null;
  /** meaning: see the word, choose the meaning; english: the other way
      round; listen: only hear it; type: write it */
  kind: "meaning" | "english" | "listen" | "type";
  options: string[];
  answer: string;
};

const question = (
  word: QuizWord,
  kind: GameQuestion["kind"],
  pool: QuizWord[],
  random: () => number
): GameQuestion => {
  const meaning = mainMeaning(word.meaningFa);
  const choices = shuffle([word, ...pickWrong(word, pool, random)], random);
  const show = (w: QuizWord) =>
    kind === "english" ? w.english : mainMeaning(w.meaningFa);
  return {
    wordId: word.id,
    english: word.english,
    meaning,
    audioUrl: word.audioUrl,
    kind,
    options: kind === "type" ? [] : choices.map(show),
    answer: kind === "type" ? word.english : show(word),
  };
};

/** `words`: the learner's words, the most important ones first. */
export const buildGame = (
  game: Game,
  words: QuizWord[],
  pool: QuizWord[],
  random: () => number
): GameQuestion[] => {
  if (words.length === 0) return [];
  const count = game === "blitz" ? 60 : game === "duel" ? 24 : BOSS_HP;
  // the boss asks the hardest words, blitz and duel mix the first 40
  const deck =
    game === "boss" ? words.slice(0, BOSS_HP) : shuffle(words.slice(0, 40), random);
  return Array.from({ length: count }, (_, i) => {
    const kind =
      game === "duel"
        ? "listen"
        : game === "boss" && i >= BOSS_HP - 3
          ? "type"
          : i % 2 === 0
            ? "meaning"
            : "english";
    return question(deck[i % deck.length], kind, pool, random);
  });
};

/** Two points per right answer, ten extra for winning. */
export const gameXp = (right: number, won: boolean) =>
  Math.min(right * 2, 50) + (won ? 10 : 0);

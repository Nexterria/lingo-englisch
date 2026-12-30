/**
 * Vocabulary quiz: a round of word-only exercises built from the dictionary
 * (table `words`), without grammar or sentences. Pure, so it can be tested.
 */

export type QuizWord = {
  id: number;
  english: string;
  meaningFa: string;
  audioUrl: string | null;
};

export type VocabText = {
  meaningOf: (english: string) => string;
  wordFor: (persian: string) => string;
  typeWord: (persian: string) => string;
  match: string;
};

export type VocabOption = {
  id: number;
  challengeId: number;
  text: string;
  correct: boolean;
  imageSrc: string | null;
  audioSrc: string | null;
  position: number;
};

export type VocabChallenge = {
  id: number;
  lessonId: number;
  type: "SELECT" | "TYPE" | "LISTEN" | "MATCH";
  question: string;
  explanation: string | null;
  part: null;
  source: string | null;
  originalId: string | null;
  validationStatus: "unverified";
  validationNotes: null;
  importedAt: Date;
  order: number;
  completed: boolean;
  wordId?: number;
  /** the English word, read aloud with the speaker button */
  speak?: { text: string; audioSrc: string | null; afterCheck: boolean };
  challengeOptions: VocabOption[];
};

export const VOCAB_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const ROUND_SIZE = 10;

/** First meaning only: "خانه، منزل" → "خانه". */
export const mainMeaning = (meaning: string) =>
  meaning
    .replace(/\(.*?\)/g, "")
    .split(/[،,؛;/]/)[0]
    .trim();

/** Short meanings only: descriptions make poor answer choices. */
export const usableWord = (word: QuizWord) => {
  const main = mainMeaning(word.meaningFa);
  return (
    main.length > 0 &&
    main.split(/\s+/).length <= 3 &&
    !/[=|;]/.test(word.english + word.meaningFa)
  );
};

/** Small seeded random generator, so a round can be rebuilt in tests. */
export const seededRandom = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
};

export const shuffle = <T>(list: T[], random: () => number) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const sameMeaning = (a: QuizWord, b: QuizWord) =>
  mainMeaning(a.meaningFa) === mainMeaning(b.meaningFa) ||
  a.english.toLowerCase() === b.english.toLowerCase();

/**
 * One round: `size` words, each asked once in a mixed way (meaning,
 * English word, listening, spelling), plus one matching exercise at the end.
 * `pool` gives the wrong answer choices (same level is best).
 */
export const buildVocabRound = ({
  words,
  pool,
  text,
  random,
  size = ROUND_SIZE,
}: {
  words: QuizWord[];
  pool: QuizWord[];
  text: VocabText;
  random: () => number;
  size?: number;
}): VocabChallenge[] => {
  const usable = words.filter(usableWord);
  const choices = pool.filter(usableWord);
  const picked = shuffle(usable, random).slice(0, size);
  let optionId = 0;
  const challenges: VocabChallenge[] = [];

  const add = (
    word: QuizWord | undefined,
    type: VocabChallenge["type"],
    question: string,
    options: Omit<VocabOption, "id" | "challengeId" | "imageSrc">[],
    originalId: string,
    // before checking only where hearing it does not give the answer away
    afterCheck = true
  ) => {
    const id = -(challenges.length + 1);
    challenges.push({
      id,
      lessonId: 0,
      type,
      question,
      explanation: word ? `${word.english}: ${word.meaningFa}` : null,
      part: null,
      source: "openjam",
      originalId,
      validationStatus: "unverified",
      validationNotes: null,
      importedAt: new Date(0),
      order: challenges.length + 1,
      completed: false,
      wordId: word?.id,
      speak: word
        ? { text: word.english, audioSrc: word.audioUrl, afterCheck }
        : undefined,
      challengeOptions: options.map((option) => ({
        ...option,
        id: -++optionId,
        challengeId: id,
        imageSrc: null,
      })),
    });
  };

  picked.forEach((word, index) => {
    const wrong = shuffle(
      choices.filter((other) => !sameMeaning(other, word)),
      random
    )
      // one choice per Persian meaning, so no two buttons look the same
      .filter(
        (other, i, list) =>
          list.findIndex(
            (o) => mainMeaning(o.meaningFa) === mainMeaning(other.meaningFa)
          ) === i
      )
      .slice(0, 3);
    if (wrong.length < 2) return;

    const kind = index % 4;
    const fa = mainMeaning(word.meaningFa);
    if (kind === 0) {
      add(
        word,
        "SELECT",
        text.meaningOf(word.english),
        shuffle(
          [word, ...wrong].map((w) => ({
            text: mainMeaning(w.meaningFa),
            correct: w === word,
            audioSrc: null,
            position: -1,
          })),
          random
        ),
        `word:${word.id}:meaning`,
        false
      );
    } else if (kind === 1 || (kind === 2 && !word.audioUrl)) {
      add(
        word,
        "SELECT",
        text.wordFor(fa),
        shuffle(
          [word, ...wrong].map((w) => ({
            text: w.english,
            correct: w === word,
            audioSrc: w.audioUrl,
            position: -1,
          })),
          random
        ),
        `word:${word.id}:english`
      );
    } else if (kind === 2) {
      add(
        word,
        "LISTEN",
        // shown when listening is switched off in the settings
        text.wordFor(fa),
        shuffle(
          [word, ...wrong].map((w) => ({
            text: w.english,
            correct: w === word,
            audioSrc: w.audioUrl,
            position: -1,
          })),
          random
        ),
        `word:${word.id}:listen`
      );
    } else {
      add(
        word,
        "TYPE",
        text.typeWord(fa),
        [
          {
            text: word.english,
            correct: true,
            audioSrc: word.audioUrl,
            position: -1,
          },
        ],
        `word:${word.id}:type`
      );
    }
  });

  // matching: the first words of the round once more, as pairs
  const pairs = picked
    .filter(
      (word, i, list) => list.findIndex((o) => sameMeaning(o, word)) === i
    )
    .slice(0, 5);
  if (pairs.length >= 4)
    add(
      undefined,
      "MATCH",
      text.match,
      pairs.map((w) => ({
        text: `${w.english}=${mainMeaning(w.meaningFa)}`,
        correct: true,
        audioSrc: w.audioUrl,
        position: -1,
      })),
      `match:${pairs.map((w) => w.id).join(",")}`
    );

  return challenges;
};

import { randomInt } from "node:crypto";

import { notFound, redirect } from "next/navigation";

import { getLearnedWords } from "@/db/queries";
import { BOSS_MIN_WORDS, buildGame, isGame, MIN_WORDS } from "@/lib/games";
import { locale } from "@/lib/i18n";
import { TOPICS } from "@/lib/topics";
import { seededRandom, usableWord, type QuizWord } from "@/lib/vocab-quiz";

import { GameView } from "./game-view";

type Props = {
  params: Promise<{ game: string }>;
  searchParams: Promise<{ topic?: string }>;
};

const GamePage = async ({ params, searchParams }: Props) => {
  const { game } = await params;
  if (!isGame(game)) notFound();
  const { topic = "" } = await searchParams;
  if (game === "boss" && !Object.hasOwn(TOPICS, topic)) redirect("/games");

  const learned = (await getLearnedWords()).flatMap((w) =>
    w.meaningFa ? [{ ...w, meaningFa: w.meaningFa }] : []
  );
  const now = new Date().toISOString();
  const own = learned
    .filter((w) => game !== "boss" || w.category === topic)
    .filter(usableWord)
    .sort((a, b) =>
      game === "boss"
        ? // hardest first: most often forgotten, then least known
          b.lapses - a.lapses || a.ease - b.ease || a.reps - b.reps
        : // due words first
          Number(b.dueAt <= now) - Number(a.dueAt <= now) ||
          (a.dueAt < b.dueAt ? -1 : 1)
    );
  if (own.length < (game === "boss" ? BOSS_MIN_WORDS : MIN_WORDS))
    redirect("/games");

  const plain = (w: QuizWord): QuizWord => ({
    id: w.id,
    english: w.english,
    meaningFa: w.meaningFa,
    audioUrl: w.audioUrl,
  });
  const seed = randomInt(1, 1_000_000_000);
  return (
    <GameView
      key={`${game}-${topic}`}
      game={game}
      topic={game === "boss" ? topic : ""}
      topicName={game === "boss" ? TOPICS[topic][locale.lang] : ""}
      questions={buildGame(
        game,
        own.map(plain),
        learned.filter(usableWord).map(plain),
        seededRandom(seed)
      )}
    />
  );
};

export default GamePage;

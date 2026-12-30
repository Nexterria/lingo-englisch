"use client";

import { useEffect, useState, useTransition } from "react";

import { useRouter } from "next/navigation";
import { Flame, Target, Volume2 } from "lucide-react";
import { useAudio, useMount } from "react-use";
import { toast } from "sonner";

import { upsertChallengeProgress } from "@/actions/challenge-progress";
import { getDailyGoalStatus, getStreak } from "@/actions/daily-activity";
import { logExercise } from "@/actions/practice";
import { recordReviewAnswer } from "@/actions/review";
import { recordVocabAnswer } from "@/actions/vocab";
import { reduceHearts } from "@/actions/user-progress";
import { isLessonPart, LESSON_PARTS } from "@/lib/lesson-parts";
import { cn } from "@/lib/utils";
import { MAX_HEARTS } from "@/constants";
import { challengeOptions, challenges } from "@/db/schema";
import { localDateKey } from "@/lib/daily-date";
import { formatNumber, locale, t } from "@/lib/i18n";
import { isEnglish, pronounce, stopSpeaking } from "@/lib/speech";
import { exerciseSentence } from "@/lib/spoken-text";
import { normalizeAnswer } from "@/lib/answer";
import { useSkipListening } from "@/lib/listening-preference";
import { usePracticeModal } from "@/store/use-practice-modal";

import { GlossaryProvider, GlossText } from "@/components/gloss";
import type { Glossary } from "@/lib/gloss-tokens";

import { Challenge } from "./challenge";
import { Footer } from "./footer";
import { Header } from "./header";
import { ListeningControls } from "./listening-controls";
import { QuestionBubble } from "./question-bubble";
import { ResultCard } from "./result-card";
import { TipsButton } from "./tips-button";

const PERSIAN = /[\u0600-\u06FF]/;

/** The correct answer as text; sentences are put together from their tiles. */
const correctAnswer = (
  type: string,
  options: (typeof challengeOptions.$inferSelect)[]
) => {
  const correct = options.filter((option) => option.correct);
  if (type === "ORDER" || type === "TRANSLATE")
    return correct
      .sort((a, b) => a.position - b.position)
      .map((option) => option.text)
      .join(" ");
  if (type === "MATCH")
    return correct.map((option) => option.text.replace("=", " ↔ ")).join(" · ");
  return correct.map((option) => option.text).join(" / ");
};

type QuizProps = {
  initialPercentage: number;
  initialHearts: number;
  initialPoints: number;
  initialLessonId: number;
  initialLessonChallenges: (Omit<
    typeof challenges.$inferSelect,
    "grammarTopicId"
  > & {
    grammarTopicId?: number | null;
    completed: boolean;
    reviewId?: number;
    reviewKind?: "word" | "mistake";
    wordId?: number;
    speak?: { text: string; audioSrc: string | null; afterCheck: boolean };
    challengeOptions: (typeof challengeOptions.$inferSelect)[];
  })[];
  reviewMode?: boolean;
  /** vocabulary quiz: no hearts lost, wrong words go to the review */
  vocabMode?: boolean;
  glossary?: Glossary;
  finishHref?: string;
  practiceAgainHref?: string;
};

export const Quiz = ({
  initialPercentage,
  initialHearts,
  initialPoints,
  initialLessonId,
  initialLessonChallenges,
  reviewMode = false,
  vocabMode = false,
  glossary = {},
  finishHref = "/learn",
  practiceAgainHref,
}: QuizProps) => (
  <GlossaryProvider glossary={glossary}>
    <QuizInner
      initialPercentage={initialPercentage}
      initialHearts={initialHearts}
      initialPoints={initialPoints}
      initialLessonId={initialLessonId}
      initialLessonChallenges={initialLessonChallenges}
      reviewMode={reviewMode}
      vocabMode={vocabMode}
      finishHref={finishHref}
      practiceAgainHref={practiceAgainHref}
    />
  </GlossaryProvider>
);

function QuizInner({
  initialPercentage,
  initialHearts,
  initialPoints,
  initialLessonId,
  initialLessonChallenges,
  reviewMode = false,
  vocabMode = false,
  finishHref = "/learn",
  practiceAgainHref,
}: Omit<QuizProps, "glossary">) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [correctAudio, _c, correctControls] = useAudio({ src: "/correct.wav" });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [incorrectAudio, _i, incorrectControls] = useAudio({
    src: "/incorrect.wav",
  });
  const [finishAudio] = useAudio({
    src: "/finish.mp3",
    autoPlay: true,
  });
  const router = useRouter();
  const skipListening = useSkipListening();
  const [pending, startTransition] = useTransition();
  const { open: openPracticeModal } = usePracticeModal();

  useMount(() => {
    if (initialPercentage === 100) openPracticeModal();
  });

  const [lessonId] = useState(initialLessonId);
  const [hearts, setHearts] = useState(initialHearts);
  const [points, setPoints] = useState(initialPoints);
  const [percentage, setPercentage] = useState(() => {
    return initialPercentage === 100 ? 0 : initialPercentage;
  });
  const [combo, setCombo] = useState(0);
  const [comboMilestone, setComboMilestone] = useState<number | null>(null);
  const [xpBurst, setXpBurst] = useState<number | null>(null);
  const [heartEffect, setHeartEffect] = useState<"gain" | "loss" | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streakAtFinish, setStreakAtFinish] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  // second at which the current question appeared
  const [shownAt, setShownAt] = useState(0);
  // A question answered wrong moves to the end of the lesson once.
  const [challenges, setChallenges] = useState(initialLessonChallenges);
  const [total] = useState(initialLessonChallenges.length);
  const [retried, setRetried] = useState<Set<number>>(() => new Set());
  const [activeIndex, setActiveIndex] = useState(() => {
    const uncompletedIndex = challenges.findIndex(
      (challenge) => !challenge.completed
    );

    return uncompletedIndex === -1 ? 0 : uncompletedIndex;
  });

  const [selectedOption, setSelectedOption] = useState<number>();
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState<"none" | "wrong" | "correct">("none");
  const [goalReached, setGoalReached] = useState(false);

  const challenge = challenges[activeIndex];
  const hasChallenge = !!challenge;
  const options = challenge?.challengeOptions ?? [];
  const listeningChallenge =
    challenge?.type === "LISTEN" || challenge?.type === "LISTEN_TYPE";
  const effectiveType =
    skipListening && challenge?.type === "LISTEN"
      ? "SELECT"
      : skipListening && challenge?.type === "LISTEN_TYPE"
        ? "TYPE"
        : challenge?.type;
  const flashXp = (value: number) => {
    setXpBurst(value);
    setTimeout(() => setXpBurst(null), 520);
  };

  const flashHearts = (kind: "gain" | "loss") => {
    setHeartEffect(kind);
    setTimeout(() => setHeartEffect(null), 520);
  };

  const comboBonus = (nextCombo: number) =>
    nextCombo === 3 ? 5 : nextCombo === 5 ? 10 : nextCombo === 10 ? 20 : 0;

  const ready =
    challenge?.type === "TYPE" || challenge?.type === "LISTEN_TYPE"
      ? response.trim().length > 0
      : challenge?.type === "ORDER" || challenge?.type === "TRANSLATE"
        ? (() => {
            try {
              return (JSON.parse(response) as number[]).length > 0;
            } catch {
              return false;
            }
          })()
        : challenge?.type === "MATCH"
          ? (() => {
              try {
                return (
                  Object.keys(JSON.parse(response) as Record<string, number>)
                    .length === options.length
                );
              } catch {
                return false;
              }
            })()
          : selectedOption !== undefined;

  useEffect(() => {
    if (challenge) return;
    let active = true;
    Promise.all([getDailyGoalStatus(localDateKey()), getStreak(localDateKey())])
      .then(([goal, streak]) => {
        if (!active) return;
        setGoalReached(goal.reached);
        setStreakAtFinish(streak);
      })
      .catch(() => toast.error(t.errors.generic));
    return () => {
      active = false;
    };
  }, [challenge]);

  useEffect(() => {
    if (!hasChallenge) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [hasChallenge]);

  // After checking, the whole English sentence is read aloud (not before:
  // it could give the answer away). The short wait lets the
  // right/wrong sound finish.
  const sentence = challenge
    ? exerciseSentence({
        type: challenge.type,
        question: challenge.question,
        answer: correctAnswer(challenge.type, options),
      })
    : null;
  const spokenSentence = status === "none" ? null : sentence;
  useEffect(() => {
    if (!spokenSentence) return;
    const timer = setTimeout(() => pronounce(spokenSentence), 700);
    return () => {
      clearTimeout(timer);
      stopSpeaking();
    };
  }, [spokenSentence]);

  const onNext = () => {
    setShownAt(elapsedSeconds);
    setActiveIndex((current) => current + 1);
    setResponse("");
  };

  const onFinish = () => {
    router.push(finishHref);
    // the number of due cards in the menu has changed
    router.refresh();
  };

  const onSelect = (id: number) => {
    if (status !== "none") return;

    setSelectedOption(id);
  };

  const onContinue = () => {
    if (!ready) return;

    if (status === "wrong") {
      // The question comes back at the end: once in a lesson, in the review
      // until it is right (asked again at once, it would only be copied).
      if (reviewMode || !retried.has(challenge.id)) {
        setRetried((prev) => new Set(prev).add(challenge.id));
        setChallenges((prev) => [...prev, challenge]);
      }
      onNext();
      setStatus("none");
      setSelectedOption(undefined);
      setResponse("");
      return;
    }

    if (status === "correct") {
      onNext();
      setStatus("none");
      setSelectedOption(undefined);
      setResponse("");
      return;
    }

    const correctOption = options.find((option) => option.correct);

    if (!correctOption && challenge.type !== "MATCH") return;

    let correct = false;
    if (challenge.type === "TYPE" || challenge.type === "LISTEN_TYPE") {
      correct = options.some(
        (option) =>
          option.correct &&
          normalizeAnswer(option.text) === normalizeAnswer(response)
      );
    } else if (challenge.type === "ORDER" || challenge.type === "TRANSLATE") {
      try {
        const selectedIds = JSON.parse(response) as number[];
        const said = selectedIds
          .map((id) => options.find((option) => option.id === id)?.text ?? "")
          .join(" ");
        const expected = options
          .filter((option) => option.correct)
          .sort((a, b) => a.position - b.position)
          .map((option) => option.text)
          .join(" ");
        correct = normalizeAnswer(said) === normalizeAnswer(expected);
      } catch {
        correct = false;
      }
    } else if (challenge.type === "MATCH") {
      try {
        const matches = JSON.parse(response) as Record<string, number>;
        const correctPairs = options.filter((option) => option.correct);
        correct =
          Object.keys(matches).length === correctPairs.length &&
          correctPairs.every((option) => matches[option.id] === option.id);
      } catch {
        correct = false;
      }
    } else {
      correct = correctOption?.id === selectedOption;
    }

    // every answer is kept for the statistics; a failure here must not
    // stop the lesson
    void logExercise(
      {
        kind: reviewMode ? "review" : vocabMode ? "vocab" : "lesson",
        // cards made on the fly have no exercise in the database
        challengeId:
          vocabMode ||
          challenge.wordId != null ||
          challenge.reviewKind === "mistake"
            ? null
            : challenge.id,
        wordId: challenge.wordId ?? null,
        type: challenge.type,
        correct,
        ms: (elapsedSeconds - shownAt) * 1000,
      },
      localDateKey()
    ).catch(() => undefined);

    if (reviewMode) {
      const reviewId = challenge.reviewId;
      if (reviewId === undefined) return;

      startTransition(() => {
        recordReviewAnswer(
          reviewId,
          correct,
          localDateKey(),
          challenge.reviewKind
        )
          .then(() => {
            if (correct) {
              void correctControls.play();
              setStatus("correct");
              setCorrectCount((prev) => prev + 1);
              flashXp(5);
              setEarnedXp((prev) => prev + 5);
              setPoints((prev) => prev + 5);
              setPercentage((prev) =>
                total === 0 ? prev : Math.min(prev + 100 / total, 100)
              );
            } else {
              void incorrectControls.play();
              setWrongCount((prev) => prev + 1);
              setStatus("wrong");
            }
          })
          .catch(() => toast.error(t.errors.generic));
      });
      return;
    }

    if (vocabMode) {
      const finalTry = retried.has(challenge.id);
      const xp = 5;
      startTransition(() => {
        recordVocabAnswer(challenge.wordId ?? null, correct, localDateKey())
          .then(() => {
            if (correct) {
              void correctControls.play();
              setStatus("correct");
              setCombo((prev) => prev + 1);
              flashXp(xp);
              setCorrectCount((prev) => prev + 1);
              setEarnedXp((prev) => prev + xp);
              setPoints((prev) => prev + xp);
            } else {
              void incorrectControls.play();
              setStatus("wrong");
              setCombo(0);
              setWrongCount((prev) => prev + 1);
            }
            if (correct || finalTry)
              setPercentage((prev) =>
                total === 0 ? prev : Math.min(prev + 100 / total, 100)
              );
          })
          .catch(() => toast.error(t.errors.generic));
      });
      return;
    }

    if (correct) {
      const nextCombo = combo + 1;
      const bonus = comboBonus(nextCombo);
      const xp = 10 + bonus;
      startTransition(() => {
        upsertChallengeProgress(challenge.id, localDateKey(), bonus)
          .then(() => {
            void correctControls.play();
            setStatus("correct");
            setCombo(nextCombo);
            if (bonus > 0) {
              setComboMilestone(nextCombo);
              setTimeout(() => setComboMilestone(null), 520);
            }
            flashXp(xp);
            setPercentage((prev) =>
              total === 0 ? prev : Math.min(prev + 100 / total, 100)
            );
            setCorrectCount((prev) => prev + 1);
            setEarnedXp((prev) => prev + xp);
            setPoints((prev) => prev + xp);

            // every correct answer gives one heart back
            setHearts((prev) => {
              const next = Math.min(prev + 1, MAX_HEARTS);
              if (next !== prev) flashHearts("gain");
              return next;
            });
          })
          .catch(() => toast.error(t.errors.generic));
      });
    } else {
      const finalTry = retried.has(challenge.id);
      setCombo(0);
      setWrongCount((prev) => prev + 1);
      startTransition(() => {
        reduceHearts(challenge.id, finalTry, localDateKey())
          .then((response) => {
            void incorrectControls.play();
            setStatus("wrong");
            // wrong again at the end: it is in the review now, the lesson
            // goes on without it
            if (finalTry)
              setPercentage((prev) =>
                total === 0 ? prev : Math.min(prev + 100 / total, 100)
              );

            if (!response?.error)
              setHearts((prev) => {
                const next = Math.max(prev - 1, 0);
                if (next !== prev) flashHearts("loss");
                return next;
              });
          })
          .catch(() => toast.error(t.errors.generic));
      });
    }
  };

  const elapsedSafe = Math.max(elapsedSeconds, 1);
  const elapsedLabel = `${Math.floor(elapsedSafe / 60)}:${String(
    elapsedSafe % 60
  ).padStart(2, "0")}`;
  const accuracy = Math.round(
    (correctCount / Math.max(correctCount + wrongCount, 1)) * 100
  );

  if (!challenge) {
    return (
      <>
        {finishAudio}
        <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-y-4 text-center lg:gap-y-8">
          <span className="inline-flex h-20 w-20 items-center justify-center rounded-full border-2 border-lingo-success bg-lingo-successSoft text-lingo-success">
            <Target className="h-10 w-10" />
          </span>

          <h1 className="text-lg font-bold text-foreground lg:text-3xl">
            {reviewMode
              ? t.review.finished
              : vocabMode
                ? t.vocab.finished
                : t.lesson.finished}
          </h1>
          {goalReached && (
            <p className="font-bold text-lingo-success">
              {t.quests.goalReached}
            </p>
          )}

            <div className="grid w-full grid-cols-2 gap-3 lg:grid-cols-4">
              <ResultCard variant="points" value={earnedXp} />
              <ResultCard variant="hearts" value={hearts} />
              <div className="rounded-2xl border border-border bg-card p-3">
                <p className="text-xs font-bold text-muted-foreground">
                  {t.lesson.accuracy}
                </p>
                <p className="mt-1 text-xl font-extrabold text-foreground">
                  {formatNumber(accuracy)}%
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-3">
                <p className="text-xs font-bold text-muted-foreground">
                  {t.lesson.time}
                </p>
                <p className="mt-1 text-xl font-extrabold text-foreground">
                  {elapsedLabel}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-lingo-gold bg-lingo-goldSoft px-3 py-1 font-bold text-lingo-goldForeground">
              <Flame className="h-4 w-4" />
              {t.lesson.streakLabel(
                formatNumber(streakAtFinish ?? 0),
                formatNumber(combo)
              )}
            </div>
        </div>

        <Footer
          lessonId={reviewMode || vocabMode ? undefined : lessonId}
          practiceAgainHref={practiceAgainHref}
          status="completed"
          onCheckAction={onFinish}
        />
      </>
    );
  }

  const translate = challenge.type === "TRANSLATE";
  // Building a sentence: the question is its Persian translation (older
  // exercises: an instruction in German)
  const buildSentence =
    challenge.type === "ORDER" && !/[A-Za-z]/.test(challenge.question);
  const part =
    challenge.part && isLessonPart(challenge.part) ? challenge.part : null;
  const title =
    challenge.type === "ASSIST"
      ? t.lesson.selectMeaning
      : translate
        ? isEnglish(challenge.question) && !PERSIAN.test(challenge.question)
          ? t.lesson.translateToFa
          : t.lesson.translateToEn
        : listeningChallenge && !skipListening
          ? t.lesson.listenQuestion
          : buildSentence
            ? t.lesson.buildSentence
            : challenge.question;
  const titleDir = /^[A-Za-zÄÖÜ]/.test(title) ? "ltr" : locale.dir;
  // Hints are always on where they cannot give the answer away (sentences
  // to translate or complete); elsewhere after checking.
  const hintsOn =
    status !== "none" ||
    translate ||
    challenge.type === "ORDER" ||
    challenge.question.includes("___");
  const correctAnswerText = correctAnswer(challenge.type, options);
  return (
    <>
      {incorrectAudio}
      {correctAudio}
      <Header
        hearts={hearts}
        points={points}
        percentage={percentage}
        heartEffect={heartEffect}
        xpBurst={xpBurst}
      />

      <div className="flex-1">
        <div className="flex h-full items-center justify-center">
          <div className="flex w-full flex-col gap-y-12 px-6 lg:min-h-[350px] lg:w-[600px] lg:px-0">
            {comboMilestone && (
              <div className="mx-auto -mb-9 inline-flex items-center gap-2 rounded-full border border-lingo-gold bg-lingo-goldSoft px-3 py-1 text-sm font-bold text-lingo-goldForeground motion-safe:animate-pop-in lg:mx-0">
                <Flame className="h-4 w-4" />
                {t.lesson.comboBonus(
                  formatNumber(comboMilestone),
                  formatNumber(comboBonus(comboMilestone))
                )}
              </div>
            )}
            {part && (
              <div className="-mb-8 flex items-center justify-center gap-x-2 lg:justify-start">
                <span className="rounded-full bg-lingo-primarySoft px-3 py-1 text-xs font-bold text-brand-700">
                  {t.lesson.parts[part]}
                </span>
                <span className="flex gap-x-1" aria-hidden>
                  {LESSON_PARTS.map((p) => (
                    <span
                      key={p}
                      className={cn(
                        "h-1.5 w-4 rounded-full",
                        LESSON_PARTS.indexOf(p) <= LESSON_PARTS.indexOf(part)
                          ? "bg-lingo-primary"
                          : "bg-border"
                      )}
                    />
                  ))}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-center text-lg font-bold text-foreground lg:text-start lg:text-3xl">
                {/* A German question with Persian words in it („bath“, حمام)
                    stays left-to-right as a whole, also in the Persian UI. */}
                <bdi dir={titleDir}>
                  <GlossText
                    text={title}
                    base={titleDir}
                    // only English gap sentences: in a German instruction
                    // "den" and "die" would be explained as English words
                    enabled={hintsOn && challenge.question.includes("___")}
                  />
                </bdi>
              </h1>
              {challenge.speak &&
                (!challenge.speak.afterCheck || status !== "none") && (
                  <button
                    type="button"
                    onClick={() =>
                      pronounce(
                        challenge.speak!.text,
                        challenge.speak!.audioSrc
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-4 border-brand-300 bg-brand-50 px-3 py-2 font-bold text-brand-700 hover:brightness-95 active:border-b-2"
                    aria-label={`${t.lesson.listen}: ${challenge.speak.text}`}
                  >
                    <Volume2 className="h-5 w-5" />
                    <span dir="ltr" lang="en" className="hidden sm:inline">
                      {challenge.speak.text}
                    </span>
                  </button>
                )}
              {/* the explanation names the answer: only after checking */}
              <TipsButton
                explanation={status === "none" ? null : challenge.explanation}
              />
            </div>

            <div>
              {listeningChallenge && !skipListening && (
                <ListeningControls
                  text={options.find((option) => option.correct)?.text ?? ""}
                  audioSrc={
                    options.find((option) => option.correct)?.audioSrc ?? null
                  }
                />
              )}
              {(challenge.type === "ASSIST" || translate || buildSentence) && (
                <QuestionBubble question={challenge.question} hints={hintsOn} />
              )}

              <Challenge
                key={`${activeIndex}-${challenge.id}`}
                options={options}
                onSelect={onSelect}
                status={status}
                selectedOption={selectedOption}
                disabled={pending}
                type={effectiveType ?? challenge.type}
                response={response}
                onResponseChange={setResponse}
              />

              {spokenSentence && (
                <button
                  type="button"
                  onClick={() => pronounce(spokenSentence)}
                  className="mt-5 inline-flex max-w-full items-center gap-2 rounded-xl border-2 border-b-4 border-brand-300 bg-brand-50 px-3 py-2 text-start font-bold text-brand-700 hover:brightness-95 active:border-b-2"
                  aria-label={`${t.lesson.listenSentence}: ${spokenSentence}`}
                >
                  <Volume2 className="h-5 w-5 shrink-0" />
                  <span dir="ltr" lang="en">
                    {spokenSentence}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer
        disabled={!!challenge && (pending || !ready)}
        status={status}
        onCheckAction={onContinue}
        explanation={challenge.explanation}
        correctAnswer={correctAnswerText}
      />
    </>
  );
}

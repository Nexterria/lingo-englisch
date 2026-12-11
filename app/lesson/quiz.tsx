"use client";

import { useEffect, useState, useTransition } from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";
import Confetti from "react-confetti";
import { useAudio, useWindowSize, useMount } from "react-use";
import { toast } from "sonner";

import { upsertChallengeProgress } from "@/actions/challenge-progress";
import { getDailyGoalStatus } from "@/actions/daily-activity";
import { recordReviewAnswer } from "@/actions/review";
import { reduceHearts } from "@/actions/user-progress";
import { isLessonPart, LESSON_PARTS } from "@/lib/lesson-parts";
import { cn } from "@/lib/utils";
import { MAX_HEARTS } from "@/constants";
import { challengeOptions, challenges } from "@/db/schema";
import { localDateKey } from "@/lib/daily-date";
import { t } from "@/lib/i18n";
import { isEnglish } from "@/lib/speech";
import { normalizeAnswer } from "@/lib/answer";

const PERSIAN = /[\u0600-\u06FF]/;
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

type QuizProps = {
  initialPercentage: number;
  initialHearts: number;
  initialLessonId: number;
  initialLessonChallenges: (typeof challenges.$inferSelect & {
    completed: boolean;
    reviewId?: number;
    challengeOptions: (typeof challengeOptions.$inferSelect)[];
  })[];
  reviewMode?: boolean;
  glossary?: Glossary;
};

export const Quiz = ({
  initialPercentage,
  initialHearts,
  initialLessonId,
  initialLessonChallenges,
  reviewMode = false,
  glossary = {},
}: QuizProps) => (
  <GlossaryProvider glossary={glossary}>
    <QuizInner
      initialPercentage={initialPercentage}
      initialHearts={initialHearts}
      initialLessonId={initialLessonId}
      initialLessonChallenges={initialLessonChallenges}
      reviewMode={reviewMode}
    />
  </GlossaryProvider>
);

const QuizInner = ({
  initialPercentage,
  initialHearts,
  initialLessonId,
  initialLessonChallenges,
  reviewMode = false,
}: Omit<QuizProps, "glossary">) => {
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
  const { width, height } = useWindowSize();

  const router = useRouter();
  const skipListening = useSkipListening();
  const [pending, startTransition] = useTransition();
  const { open: openPracticeModal } = usePracticeModal();

  useMount(() => {
    if (initialPercentage === 100) openPracticeModal();
  });

  const [lessonId] = useState(initialLessonId);
  const [hearts, setHearts] = useState(initialHearts);
  const [percentage, setPercentage] = useState(() => {
    return initialPercentage === 100 ? 0 : initialPercentage;
  });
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
  const options = challenge?.challengeOptions ?? [];
  const listeningChallenge =
    challenge?.type === "LISTEN" || challenge?.type === "LISTEN_TYPE";
  const effectiveType =
    skipListening && challenge?.type === "LISTEN"
      ? "SELECT"
      : skipListening && challenge?.type === "LISTEN_TYPE"
        ? "TYPE"
        : challenge?.type;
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
    if (challenge || reviewMode) return;
    let active = true;
    getDailyGoalStatus(localDateKey())
      .then(({ reached }) => {
        if (active) setGoalReached(reached);
      })
      .catch(() => toast.error(t.errors.generic));
    return () => {
      active = false;
    };
  }, [challenge, reviewMode]);

  const onNext = () => {
    setActiveIndex((current) => current + 1);
    setResponse("");
  };

  const onFinish = () => {
    if (reviewMode) {
      router.refresh();
      return;
    }

    router.push("/learn");
  };

  const onSelect = (id: number) => {
    if (status !== "none") return;

    setSelectedOption(id);
  };

  const onContinue = () => {
    if (!ready) return;

    if (status === "wrong") {
      // In a lesson the question comes back at the end (once); in the
      // review it is asked again right away.
      if (!reviewMode) {
        if (!retried.has(challenge.id)) {
          setRetried((prev) => new Set(prev).add(challenge.id));
          setChallenges((prev) => [...prev, challenge]);
        }
        onNext();
      }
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

    if (reviewMode) {
      const reviewId = challenge.reviewId;
      if (reviewId === undefined) return;

      startTransition(() => {
        recordReviewAnswer(reviewId, correct, localDateKey())
          .then(() => {
            if (correct) {
              void correctControls.play();
              setStatus("correct");
              setPercentage((prev) =>
                total === 0 ? prev : Math.min(prev + 100 / total, 100)
              );
            } else {
              void incorrectControls.play();
              setStatus("wrong");
            }
          })
          .catch(() => toast.error(t.errors.generic));
      });
      return;
    }

    if (correct) {
      startTransition(() => {
        upsertChallengeProgress(challenge.id, localDateKey())
          .then(() => {
            void correctControls.play();
            setStatus("correct");
            setPercentage((prev) =>
              total === 0 ? prev : Math.min(prev + 100 / total, 100)
            );

            // every correct answer gives one heart back
            setHearts((prev) => Math.min(prev + 1, MAX_HEARTS));
          })
          .catch(() => toast.error(t.errors.generic));
      });
    } else {
      const finalTry = retried.has(challenge.id);
      startTransition(() => {
        reduceHearts(challenge.id, finalTry)
          .then((response) => {
            void incorrectControls.play();
            setStatus("wrong");
            // wrong again at the end: it is in the review now, the lesson
            // goes on without it
            if (finalTry)
              setPercentage((prev) =>
                total === 0 ? prev : Math.min(prev + 100 / total, 100)
              );

            if (!response?.error) setHearts((prev) => Math.max(prev - 1, 0));
          })
          .catch(() => toast.error(t.errors.generic));
      });
    }
  };

  if (!challenge) {
    return (
      <>
        {finishAudio}
        <Confetti
          recycle={false}
          numberOfPieces={500}
          tweenDuration={10_000}
          width={width}
          height={height}
        />
        <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center gap-y-4 text-center lg:gap-y-8">
          <Image
            src="/finish.svg"
            alt=""
            className="hidden lg:block"
            height={100}
            width={100}
          />

          <Image
            src="/finish.svg"
            alt=""
            className="block lg:hidden"
            height={100}
            width={100}
          />

          <h1 className="text-lg font-bold text-neutral-700 lg:text-3xl">
            {reviewMode ? t.review.finished : t.lesson.finished}
          </h1>
          {!reviewMode && goalReached && (
            <p className="font-bold text-emerald-600">{t.quests.goalReached}</p>
          )}

          {!reviewMode && (
            <div className="flex w-full items-center gap-x-4">
              <ResultCard variant="points" value={total * 10} />
              <ResultCard variant="hearts" value={hearts} />
            </div>
          )}
        </div>

        <Footer
          lessonId={reviewMode ? undefined : lessonId}
          status="completed"
          onCheck={onFinish}
        />
      </>
    );
  }

  const translate = challenge.type === "TRANSLATE";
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
          : challenge.question;
  // Hints are always on where they cannot give the answer away (sentences
  // to translate or complete); elsewhere after checking.
  const hintsOn =
    status !== "none" ||
    translate ||
    challenge.type === "ORDER" ||
    challenge.question.includes("___");
  return (
    <>
      {incorrectAudio}
      {correctAudio}
      <Header hearts={hearts} percentage={percentage} />

      <div className="flex-1">
        <div className="flex h-full items-center justify-center">
          <div className="flex w-full flex-col gap-y-12 px-6 lg:min-h-[350px] lg:w-[600px] lg:px-0">
            {part && (
              <div className="-mb-8 flex items-center justify-center gap-x-2 lg:justify-start">
                <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-sky-700 dark:bg-sky-900/50 dark:text-sky-200">
                  {t.lesson.parts[part]}
                </span>
                <span className="flex gap-x-1" aria-hidden>
                  {LESSON_PARTS.map((p) => (
                    <span
                      key={p}
                      className={cn(
                        "h-1.5 w-4 rounded-full",
                        LESSON_PARTS.indexOf(p) <= LESSON_PARTS.indexOf(part)
                          ? "bg-sky-400"
                          : "bg-neutral-200 dark:bg-neutral-700"
                      )}
                    />
                  ))}
                </span>
              </div>
            )}
            <h1 className="text-center text-lg font-bold text-neutral-700 lg:text-start lg:text-3xl">
              <GlossText text={title} enabled={hintsOn && !translate} />
            </h1>

            <div>
              {listeningChallenge && !skipListening && (
                <ListeningControls
                  text={options.find((option) => option.correct)?.text ?? ""}
                  audioSrc={
                    options.find((option) => option.correct)?.audioSrc ?? null
                  }
                />
              )}
              {(challenge.type === "ASSIST" || translate) && (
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
            </div>
          </div>
        </div>
      </div>

      <Footer
        disabled={!!challenge && (pending || !ready)}
        status={status}
        onCheck={onContinue}
        explanation={challenge.explanation}
      />
    </>
  );
};

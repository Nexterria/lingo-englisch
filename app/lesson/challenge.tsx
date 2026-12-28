import { useEffect, useMemo, useState } from "react";

import { challengeOptions, challenges } from "@/db/schema";
import { t } from "@/lib/i18n";
import { pronounce } from "@/lib/speech";
import { buildMatchColumns } from "@/lib/match-order";
import { cn } from "@/lib/utils";

import { Card } from "./card";

type ChallengeProps = {
  options: (typeof challengeOptions.$inferSelect)[];
  onSelect: (id: number) => void;
  status: "correct" | "wrong" | "none";
  selectedOption?: number;
  disabled?: boolean;
  type: (typeof challenges.$inferSelect)["type"];
  response: string;
  onResponseChange: (value: string) => void;
};

const PairBadge = ({ n }: { n: number }) => (
  <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white">
    {n}
  </span>
);

export const Challenge = ({
  options,
  onSelect,
  status,
  selectedOption,
  disabled,
  type,
  response,
  onResponseChange,
}: ChallengeProps) => {
  const [selectedEnglishId, setSelectedEnglishId] = useState<number>();
  const [matchOrder, setMatchOrder] = useState<{
    englishIds: number[];
    persianIds: number[];
  }>(() => ({
    englishIds: options.map((option) => option.id),
    persianIds: options.map((option) => option.id),
  }));
  const matchSeed = useMemo(
    () => options.map((option) => option.id).join(","),
    [options]
  );

  // Shuffle only in the browser to avoid hydration mismatches.
  useEffect(() => {
    if (type !== "MATCH") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMatchOrder(buildMatchColumns(options.map((option) => option.id)));
    setSelectedEnglishId(undefined);
    // options are represented by matchSeed to keep rerenders deterministic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, matchSeed]);

  if (type === "TYPE" || type === "LISTEN_TYPE")
    return (
      <input
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        dir="ltr"
        lang="en"
        value={response}
        onChange={(event) => onResponseChange(event.target.value)}
        disabled={disabled || status !== "none"}
        aria-label={t.lesson.typeAnswer}
        placeholder={t.lesson.typeAnswer}
        className="w-full rounded-2xl border-2 border-b-4 bg-white px-5 py-4 text-lg text-neutral-800 outline-none focus:border-brand-500 dark:bg-card dark:text-card-foreground"
      />
    );

  if (type === "ORDER" || type === "TRANSLATE") {
    let selectedIds: number[] = [];
    try {
      selectedIds = JSON.parse(response) as number[];
    } catch {
      selectedIds = [];
    }

    const selected = selectedIds
      .map((id) => options.find((option) => option.id === id))
      .filter((option): option is (typeof options)[number] => !!option);
    const available = options.filter(
      (option) => !selectedIds.includes(option.id)
    );
    // Persian sentences are built right to left.
    const tileDir = options.some(
      (option) => option.correct && /[\u0600-\u06FF]/.test(option.text)
    )
      ? "rtl"
      : "ltr";

    return (
      <div className="space-y-5">
        <div
          dir={tileDir}
          className="flex min-h-16 flex-wrap items-center justify-start gap-2 rounded-xl border-2 border-dashed p-3"
          aria-live="polite"
        >
          {selected.map((option) => (
            <button
              type="button"
              key={option.id}
              disabled={disabled || status !== "none"}
              onClick={() =>
                onResponseChange(
                  JSON.stringify(selectedIds.filter((id) => id !== option.id))
                )
              }
              className="rounded-lg border-2 border-b-4 bg-white px-3 py-2 font-semibold dark:bg-card"
              aria-label={`${option.text}, ${t.lesson.removeTile}`}
            >
              {option.text}
            </button>
          ))}
        </div>
        <div dir={tileDir} className="flex flex-wrap justify-center gap-2">
          {available.map((option) => (
            <button
              type="button"
              key={option.id}
              disabled={disabled || status !== "none"}
              onClick={() =>
                onResponseChange(JSON.stringify([...selectedIds, option.id]))
              }
              className="rounded-lg border-2 border-b-4 bg-white px-3 py-2 font-semibold hover:bg-slate-50 dark:bg-card dark:hover:bg-accent"
            >
              {option.text}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (type === "MATCH") {
    let matches: Record<string, number> = {};
    try {
      matches = JSON.parse(response) as Record<string, number>;
    } catch {
      matches = {};
    }
    const pairById = new Map(
      options.map((option) => {
        const [english, persian] = option.text.split("=", 2);
        return [option.id, { english, persian }] as const;
      })
    );
    const optionById = new Map(options.map((option) => [option.id, option]));
    const englishOptions = matchOrder.englishIds
      .map((id) => optionById.get(id))
      .filter((option): option is (typeof options)[number] => !!option);
    const persianOptions = matchOrder.persianIds
      .map((id) => optionById.get(id))
      .filter((option): option is (typeof options)[number] => !!option);

    const match = (persianId: number) => {
      if (selectedEnglishId === undefined) return;
      const next = { ...matches };
      for (const [englishId, existingPersianId] of Object.entries(next))
        if (
          Number(englishId) === selectedEnglishId ||
          existingPersianId === persianId
        )
          delete next[englishId];
      next[selectedEnglishId] = persianId;
      onResponseChange(JSON.stringify(next));
      setSelectedEnglishId(undefined);
    };

    return (
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          {englishOptions.map((option, index) => {
            const pair = pairById.get(option.id)!;
            const isMatched = option.id in matches;
            return (
              <button
                type="button"
                key={option.id}
                disabled={disabled || status !== "none"}
                onClick={() => {
                  pronounce(pair.english, option.audioSrc);
                  setSelectedEnglishId(option.id);
                }}
                className={cn(
                  "min-h-14 rounded-xl border-2 border-b-4 bg-white p-2 text-start font-semibold dark:bg-card",
                  selectedEnglishId === option.id &&
                    "border-brand-500 bg-brand-50 text-brand-700",
                  isMatched &&
                    selectedEnglishId !== option.id &&
                    "border-sky-300 bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-100"
                )}
                dir="ltr"
                lang="en"
              >
                {isMatched && <PairBadge n={index + 1} />}
                {pair.english}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2">
          {persianOptions.map((option) => {
            const pair = pairById.get(option.id)!;
            const partner = Object.entries(matches).find(
              ([, persianId]) => persianId === option.id
            );
            const isMatched = !!partner;
            const partnerIndex = partner
              ? englishOptions.findIndex((o) => o.id === Number(partner[0]))
              : -1;
            return (
              <button
                type="button"
                key={option.id}
                disabled={disabled || status !== "none"}
                onClick={() => match(option.id)}
                className={cn(
                  "min-h-14 rounded-xl border-2 border-b-4 bg-white p-2 text-start dark:bg-card",
                  isMatched &&
                    "border-sky-300 bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-100"
                )}
                dir="rtl"
                lang="fa"
              >
                {isMatched && <PairBadge n={partnerIndex + 1} />}
                {pair.persian}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-2",
        type === "ASSIST" && "grid-cols-1",
        type === "SELECT" &&
          "grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]"
      )}
    >
      {options.map((option, i) => (
        <Card
          key={option.id}
          id={option.id}
          text={option.text}
          imageSrc={option.imageSrc}
          shortcut={`${i + 1}`}
          selected={selectedOption === option.id}
          onClick={() => onSelect(option.id)}
          status={status}
          audioSrc={option.audioSrc}
          disabled={disabled}
          type={type}
        />
      ))}
    </div>
  );
};

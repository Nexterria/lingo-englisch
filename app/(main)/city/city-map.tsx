"use client";

import { useState } from "react";

import { Volume2 } from "lucide-react";

import { formatNumber, t } from "@/lib/i18n";
import { pronounce } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { WordStage } from "@/lib/word-review";

type CityWord = {
  id: number;
  english: string;
  meaning: string;
  audioUrl: string | null;
  stage: WordStage;
  dark: boolean;
};
export type District = { key: string; name: string; words: CityWord[] };

const KEPT = ["🏢", "🏛️", "🏰", "🏫", "🏦", "🏨", "🏬", "🏟️"];

/** the same word always gets the same building */
const building = (word: CityWord) => {
  if (word.stage === "new") return "🏗️";
  if (word.stage === "growing") return "🏠";
  const sum = [...word.english].reduce((s, c) => s + c.charCodeAt(0), 0);
  return KEPT[sum % KEPT.length];
};

export const CityMap = ({ districts }: { districts: District[] }) => {
  const [selected, setSelected] = useState<CityWord | null>(null);
  return (
    <>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <li>🏗️ {t.city.new}</li>
        <li>🏠 {t.city.growing}</li>
        <li>🏢 {t.city.kept}</li>
        <li>
          <span className="opacity-40 grayscale">🏠</span> {t.city.dark}
        </li>
      </ul>
      <p className="mb-4 text-sm text-muted-foreground">{t.city.tap}</p>

      <div className="grid gap-4 pb-24 sm:grid-cols-2">
        {districts.map((district) => {
          const kept = district.words.filter((w) => w.stage === "kept").length;
          return (
            <section
              key={district.key}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <h2 className="flex items-baseline justify-between gap-2 px-4 pt-3 font-extrabold">
                {district.name}
                <span className="text-sm font-bold tabular-nums text-muted-foreground">
                  {formatNumber(kept)} / {formatNumber(district.words.length)}
                </span>
              </h2>
              <div className="flex flex-wrap items-end gap-1 px-3 pb-1 pt-3">
                {district.words.map((word) => (
                  <button
                    key={word.id}
                    type="button"
                    onClick={() => {
                      setSelected(word);
                      pronounce(word.english, word.audioUrl);
                    }}
                    aria-label={word.english}
                    aria-pressed={selected?.id === word.id}
                    className={cn(
                      "flex h-11 w-11 items-end justify-center rounded-lg leading-none transition hover:-translate-y-0.5",
                      word.stage === "kept"
                        ? "text-4xl"
                        : word.stage === "growing"
                          ? "text-3xl"
                          : "text-2xl",
                      word.dark && "opacity-40 grayscale",
                      selected?.id === word.id &&
                        "bg-brand-100 opacity-100 ring-2 ring-brand-500"
                    )}
                  >
                    <span aria-hidden>{building(word)}</span>
                  </button>
                ))}
              </div>
              {/* the ground the houses stand on */}
              <div aria-hidden className="h-2 bg-brand-400" />
            </section>
          );
        })}
      </div>

      {selected && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-4 rounded-2xl border-2 border-brand-500 bg-card p-3 shadow-xl"
        >
          <span aria-hidden className="text-4xl leading-none">
            {building(selected)}
          </span>
          <div className="min-w-0 flex-1">
            <p lang="en" dir="ltr" className="text-start text-lg font-extrabold">
              {selected.english}
            </p>
            <p>
              <bdi lang="fa">{selected.meaning}</bdi>
            </p>
          </div>
          <button
            type="button"
            onClick={() => pronounce(selected.english, selected.audioUrl)}
            aria-label={t.lesson.listen}
            className="rounded-xl p-2 text-brand-700 hover:bg-accent"
          >
            <Volume2 className="h-6 w-6" />
          </button>
        </div>
      )}
    </>
  );
};

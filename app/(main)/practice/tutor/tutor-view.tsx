"use client";

import { useState, useTransition } from "react";

import { toast } from "sonner";

import { keepExercise, makeExercises } from "@/actions/tutor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fieldClass } from "@/components/ui/field";
import type { AiExercise } from "@/lib/ai/exercises";
import { t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { cn } from "@/lib/utils";

export const TutorView = ({
  topics,
}: {
  topics: { slug: string; title: string }[];
}) => {
  const [slug, setSlug] = useState(topics[0]?.slug ?? "");
  const [made, setMade] = useState<{ slug: string; list: AiExercise[] }>();
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  const make = () =>
    start(async () => {
      setMade(undefined);
      setFailed(false);
      try {
        const { exercises, error } = await makeExercises(slug);
        setFailed(!!error);
        setMade({ slug, list: exercises });
      } catch {
        toast.error(t.errors.generic);
      }
    });

  return (
    <>
      <Card className="space-y-4">
        <label className="block font-bold">
          {p.tutor.topic}
          <select
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            className={cn(fieldClass, "mt-2")}
          >
            {topics.map((topic) => (
              <option key={topic.slug} value={topic.slug}>
                {topic.title}
              </option>
            ))}
          </select>
        </label>
        <Button variant="primary" onClick={make} disabled={pending || !slug}>
          {pending ? p.tutor.making : p.tutor.make}
        </Button>
        <p className="text-sm text-muted-foreground">{p.tutor.privacy}</p>
        {failed && <p role="alert">{p.tutor.fail}</p>}
      </Card>
      <ul className="mt-6 space-y-3" aria-live="polite">
        {made?.list.map((exercise) => (
          <li key={exercise.sentence}>
            <Exercise slug={made.slug} exercise={exercise} />
          </li>
        ))}
      </ul>
    </>
  );
};

const Exercise = ({ slug, exercise }: { slug: string; exercise: AiExercise }) => {
  const [chosen, setChosen] = useState<string>();
  const [kept, setKept] = useState(false);
  return (
    <Card>
      <p dir="ltr" lang="en" className="mb-3 text-lg">
        {exercise.sentence.replace("___", chosen ? exercise.answer : "_____")}
      </p>
      <div dir="ltr" lang="en" className="flex flex-wrap gap-2">
        {exercise.options.map((option) => (
          <Button
            key={option}
            disabled={!!chosen}
            className={cn(
              chosen &&
                option === exercise.answer &&
                "border-lingo-success bg-lingo-successSoft disabled:opacity-100",
              chosen === option &&
                option !== exercise.answer &&
                "border-lingo-danger bg-lingo-dangerSoft"
            )}
            onClick={() => setChosen(option)}
          >
            {option}
          </Button>
        ))}
      </div>
      {chosen && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p dir="rtl" lang="fa" className="flex-1 basis-60">
            {exercise.explanation}
          </p>
          {kept ? (
            <Badge tone="gold">{p.tutor.kept}</Badge>
          ) : (
            <Button
              size="sm"
              onClick={() =>
                keepExercise(slug, exercise)
                  .then(() => setKept(true))
                  .catch(() => toast.error(t.errors.generic))
              }
            >
              {p.tutor.keep}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
};

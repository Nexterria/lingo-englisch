import type { Skill } from "@/lib/skills";

/** Where an answer was given; saved with every attempt. */
export type AttemptMeta = {
  skill: Skill;
  kind: string;
  ref: string;
  /** grammar topic (slug) */
  topic?: string;
  term?: string;
  /** written or said by the learner, not only recognised */
  active?: boolean;
};

type Base = {
  id: string;
  meta: AttemptMeta;
  /** short reason in Persian, shown after the answer */
  whyFa?: string;
};

/** One step of a practice round. */
export type PracticeItem =
  | (Base & {
      type: "choice";
      question: string;
      options: string[];
      answer: string;
      /** full English sentence, read aloud after the answer */
      sentence?: string;
    })
  | (Base & { type: "order"; hint?: string; parts: string[]; tiles: string[] })
  | (Base & { type: "dictation"; text: string; hint?: string })
  | (Base & { type: "error"; wrong: string; right: string })
  | (Base & { type: "speak"; text: string; hint?: string });

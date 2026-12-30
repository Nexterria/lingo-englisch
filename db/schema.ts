import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { MAX_HEARTS } from "@/constants";
import { CHALLENGE_TYPES } from "@/lib/challenge-types";
import { SKILLS } from "@/lib/skills";
import { VALIDATION_STATUSES } from "@/lib/validation";

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  imageSrc: text("image_src").notNull(),
});

export const coursesRelations = relations(courses, ({ many }) => ({
  userProgress: many(userProgress),
  units: many(units),
}));

export const units = pgTable("units", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(), // topic, e.g. "Begrüßung"
  description: text("description").notNull(),
  level: text("level").notNull().default("A1"), // CEFR level: A1 … C2
  icon: text("icon"), // emoji shown in the unit banner
  courseId: integer("course_id")
    .references(() => courses.id, {
      onDelete: "cascade",
    })
    .notNull(),
  order: integer("order").notNull(),
});

export const unitsRelations = relations(units, ({ many, one }) => ({
  course: one(courses, {
    fields: [units.courseId],
    references: [courses.id],
  }),
  lessons: many(lessons),
}));

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  unitId: integer("unit_id")
    .references(() => units.id, {
      onDelete: "cascade",
    })
    .notNull(),
  order: integer("order").notNull(),
});

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  unit: one(units, {
    fields: [lessons.unitId],
    references: [units.id],
  }),
  challenges: many(challenges),
}));

export const challengesEnum = pgEnum("type", [...CHALLENGE_TYPES]);

/**
 * Review status of a piece of content. Imported content starts as
 * "unverified"; automatic checks that fail set "needs_review"; only a
 * person sets "verified" (e.g. the status column of content/lessons.csv).
 */
export const validationStatusEnum = pgEnum("validation_status", [
  ...VALIDATION_STATUSES,
]);

/** Where content comes from: name, link and license (attribution). */
export const contentSources = pgTable("content_sources", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  url: text("url"),
  license: text("license").notNull(),
  licenseUrl: text("license_url"),
  // may the content be used commercially under this license?
  commercial: boolean("commercial").notNull(),
  // content made by the importer itself (rules, patterns): never "verified"
  generated: boolean("generated").notNull().default(false),
});

export const grammarTopics = pgTable("grammar_topics", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  level: text("level").notNull(),
  titleEn: text("title_en").notNull(),
  titleFa: text("title_fa").notNull(),
  titleDe: text("title_de").notNull(),
  summaryFa: text("summary_fa").notNull(),
  explanationFa: text("explanation_fa").notNull(),
  explanationDe: text("explanation_de"),
  source: text("source")
    .references(() => contentSources.key)
    .notNull(),
  originalId: text("original_id"),
  validationStatus: validationStatusEnum("validation_status")
    .notNull()
    .default("unverified"),
  importedAt: timestamp("imported_at", { mode: "date" }).notNull().defaultNow(),
  moreUrl: text("more_url"),
});

export const grammarExamples = pgTable("grammar_examples", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id")
    .references(() => grammarTopics.id, { onDelete: "cascade" })
    .notNull(),
  en: text("en").notNull(),
  fa: text("fa").notNull(),
  noteFa: text("note_fa"),
  source: text("source").notNull(),
  originalId: text("original_id"),
  validationStatus: validationStatusEnum("validation_status")
    .notNull()
    .default("unverified"),
});

export const grammarMistakes = pgTable("grammar_mistakes", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id")
    .references(() => grammarTopics.id, { onDelete: "cascade" })
    .notNull(),
  wrongEn: text("wrong_en").notNull(),
  rightEn: text("right_en").notNull(),
  whyFa: text("why_fa").notNull(),
  validationStatus: validationStatusEnum("validation_status")
    .notNull()
    .default("unverified"),
});

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id")
    .references(() => lessons.id, {
      onDelete: "cascade",
    })
    .notNull(),
  type: challengesEnum("type").notNull(),
  question: text("question").notNull(),
  // Explanation in Persian, shown after the answer is checked
  explanation: text("explanation"),
  // Part of the lesson: vocabulary, grammar, gap, translation, spelling
  part: text("part"),
  grammarTopicId: integer("grammar_topic_id").references(
    () => grammarTopics.id,
    {
      onDelete: "set null",
    }
  ),
  order: integer("order").notNull(),
  // provenance and review status
  source: text("source").references(() => contentSources.key),
  originalId: text("original_id"),
  validationStatus: validationStatusEnum("validation_status")
    .notNull()
    .default("unverified"),
  validationNotes: text("validation_notes"),
  importedAt: timestamp("imported_at", { mode: "date" }).notNull().defaultNow(),
});

export const challengesRelations = relations(challenges, ({ one, many }) => ({
  lesson: one(lessons, {
    fields: [challenges.lessonId],
    references: [lessons.id],
  }),
  grammarTopic: one(grammarTopics, {
    fields: [challenges.grammarTopicId],
    references: [grammarTopics.id],
  }),
  challengeOptions: many(challengeOptions),
  challengeProgress: many(challengeProgress),
}));

export const grammarTopicsRelations = relations(grammarTopics, ({ many }) => ({
  examples: many(grammarExamples),
  mistakes: many(grammarMistakes),
  challenges: many(challenges),
}));

export const grammarExamplesRelations = relations(
  grammarExamples,
  ({ one }) => ({
    topic: one(grammarTopics, {
      fields: [grammarExamples.topicId],
      references: [grammarTopics.id],
    }),
  })
);

export const grammarMistakesRelations = relations(
  grammarMistakes,
  ({ one }) => ({
    topic: one(grammarTopics, {
      fields: [grammarMistakes.topicId],
      references: [grammarTopics.id],
    }),
  })
);

export const challengeOptions = pgTable("challenge_options", {
  id: serial("id").primaryKey(),
  challengeId: integer("challenge_id")
    .references(() => challenges.id, {
      onDelete: "cascade",
    })
    .notNull(),
  text: text("text").notNull(),
  correct: boolean("correct").notNull(),
  imageSrc: text("image_src"),
  audioSrc: text("audio_src"),
  position: integer("position").notNull().default(-1),
});

export const challengeOptionsRelations = relations(
  challengeOptions,
  ({ one }) => ({
    challenge: one(challenges, {
      fields: [challengeOptions.challengeId],
      references: [challenges.id],
    }),
  })
);

export const challengeProgress = pgTable(
  "challenge_progress",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    challengeId: integer("challenge_id")
      .references(() => challenges.id, {
        onDelete: "cascade",
      })
      .notNull(),
    completed: boolean("completed").notNull().default(false),
  },
  (t) => [uniqueIndex("challenge_progress_user_challenge_idx").on(
      t.userId,
      t.challengeId
    )]
);

export const challengeProgressRelations = relations(
  challengeProgress,
  ({ one }) => ({
    challenge: one(challenges, {
      fields: [challengeProgress.challengeId],
      references: [challenges.id],
    }),
  })
);

export const userProgress = pgTable("user_progress", {
  userId: text("user_id").primaryKey(),
  userName: text("user_name").notNull().default("User"),
  userImageSrc: text("user_image_src").notNull().default("/en.svg"),
  activeCourseId: integer("active_course_id").references(() => courses.id, {
    onDelete: "cascade",
  }),
  hearts: integer("hearts").notNull().default(MAX_HEARTS),
  points: integer("points").notNull().default(0),
  dailyGoal: integer("daily_goal").notNull().default(20),
  // The lesson last worked on: the app continues there
  lastLessonId: integer("last_lesson_id").references(() => lessons.id, {
    onDelete: "set null",
  }),
});

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  activeCourse: one(courses, {
    fields: [userProgress.activeCourseId],
    references: [courses.id],
  }),
}));

/** Dictionary entries (from openjam), shown on the "Wörter" page. */
export const words = pgTable("words", {
  id: serial("id").primaryKey(),
  english: text("english").notNull().unique(),
  level: text("level").notNull(),
  category: text("category"),
  partOfSpeech: text("part_of_speech"),
  ipa: text("ipa"),
  audioUrl: text("audio_url"),
  meaningFa: text("meaning_fa"),
  definitionEn: text("definition_en"),
  exampleEn: text("example_en"),
  exampleFa: text("example_fa"),
  emoji: text("emoji"),
  // false: only in the dictionary, never asked (content/excluded-words.csv)
  taught: boolean("taught").notNull().default(true),
  source: text("source").notNull(),
  originalId: text("original_id"),
  validationStatus: validationStatusEnum("validation_status")
    .notNull()
    .default("unverified"),
  importedAt: timestamp("imported_at", { mode: "date" }).notNull().defaultNow(),
});

// uniqueIndex, not unique(): drizzle-kit push reads the columns of a
// two-column constraint in any order, thinks it has changed and then offers to
// empty the table.
export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    wordId: integer("word_id").references(() => words.id, {
      onDelete: "cascade",
    }),
    challengeId: integer("challenge_id").references(() => challenges.id, {
      onDelete: "cascade",
    }),
    ease: integer("ease").notNull().default(2500),
    intervalDays: integer("interval_days").notNull().default(0),
    dueAt: text("due_at").notNull(),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    lastResult: boolean("last_result"),
  },
  (t) => [
    uniqueIndex("reviews_user_word_idx").on(t.userId, t.wordId),
    uniqueIndex("reviews_user_challenge_idx").on(t.userId, t.challengeId),
  ]
);

export const reviewsRelations = relations(reviews, ({ one }) => ({
  word: one(words, {
    fields: [reviews.wordId],
    references: [words.id],
  }),
  challenge: one(challenges, {
    fields: [reviews.challengeId],
    references: [challenges.id],
  }),
}));

export const dailyActivity = pgTable(
  "daily_activity",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .references(() => userProgress.userId, { onDelete: "cascade" })
      .notNull(),
    activityDate: text("activity_date").notNull(),
    xp: integer("xp").notNull().default(0),
    lessons: integer("lessons").notNull().default(0),
    reviews: integer("reviews").notNull().default(0),
    // missions won and games played: the third part of the daily mission
    uses: integer("uses").notNull().default(0),
  },
  (t) => [uniqueIndex("daily_activity_user_date_idx").on(t.userId, t.activityDate)]
);

export const unitTips = pgTable("unit_tips", {
  id: serial("id").primaryKey(),
  level: text("level").notNull(),
  unitName: text("unit_name").notNull(),
  titleFa: text("title_fa").notNull(),
  bodyFa: text("body_fa").notNull(),
  exampleEn: text("example_en").notNull(),
  exampleFa: text("example_fa").notNull(),
});

/** Word hints in lessons: meanings, synonyms and forms (pnpm content:import). */
export const glossary = pgTable("glossary", {
  id: serial("id").primaryKey(),
  term: text("term").notNull().unique(),
  kind: text("kind").notNull().default("word"),
  level: text("level"),
  partOfSpeech: text("part_of_speech"),
  ipa: text("ipa"),
  audioUrl: text("audio_url"),
  meaningsFa: text("meanings_fa").array().notNull().default([]),
  meaningEn: text("meaning_en"),
  synonyms: text("synonyms").array().notNull().default([]),
  source: text("source").notNull(),
});

export const glossaryForms = pgTable(
  "glossary_forms",
  {
    form: text("form").notNull(),
    term: text("term").notNull(),
  },
  (t) => [primaryKey({ columns: [t.form, t.term] })]
);

/**
 * Optional AI chat (only when a provider key is set). A reply is stored as
 * "pending" first and answered in the background, so nothing is lost when
 * the phone locks.
 */
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull().default(""),
    mode: text("mode").notNull(),
    status: text("status", { enum: ["done", "pending", "error"] })
      .notNull()
      .default("done"),
    provider: text("provider"),
    error: text("error"),
    errorKind: text("error_kind"),
    // the learner's message has been searched for mistakes to practise
    checkedAt: timestamp("checked_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("chat_messages_user_idx").on(t.userId, t.id)]
);

/** Pause per AI model after a limit or an error (survives a restart). */
export const aiPauses = pgTable("ai_pauses", {
  key: text("key").primaryKey(),
  until: timestamp("until", { mode: "date" }).notNull(),
  strikes: integer("strikes").notNull().default(0),
  kind: text("kind", { enum: ["limit", "key", "denied", "error"] }).notNull(),
});

/** Sentences the learner got wrong in the chat or a mission, to practise. */
export const userMistakes = pgTable(
  "user_mistakes",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    wrong: text("wrong").notNull(),
    right: text("right").notNull(),
    why: text("why"),
    source: text("source", {
      enum: ["chat", "mission", "practice", "situation", "diary"],
    }).notNull(),
    ease: integer("ease").notNull().default(2500),
    intervalDays: integer("interval_days").notNull().default(0),
    dueAt: text("due_at").notNull(),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("user_mistakes_user_right_idx").on(t.userId, t.right)]
);

export type MissionMessage = {
  role: "ai" | "me";
  text: string;
  fix?: { wrong: string; right: string; why: string };
  hint?: string;
};

/** Role plays with the AI (lib/missions.ts has the scenes). */
export const missionRuns = pgTable(
  "mission_runs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    missionId: text("mission_id").notNull(),
    messages: jsonb("messages").$type<MissionMessage[]>().notNull(),
    goalsDone: integer("goals_done").array().notNull().default([]),
    status: text("status", { enum: ["open", "won"] })
      .notNull()
      .default("open"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("mission_runs_user_idx").on(t.userId, t.id)]
);

export const gameResults = pgTable(
  "game_results",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    game: text("game", {
      enum: ["blitz", "duel", "boss", "builder", "checkpoint", "final"],
    }).notNull(),
    // boss: the topic; checkpoint and final test: "level|unit"; else empty
    topic: text("topic").notNull().default(""),
    score: integer("score").notNull(),
    won: boolean("won").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("game_results_user_idx").on(t.userId, t.game)]
);

/**
 * Every answer the learner gives, with its skill: the base for statistics,
 * weak topics and recommendations. No foreign keys to lessons or words: the
 * content is replaced by every import, the answers must stay.
 */
export const exerciseAttempts = pgTable(
  "exercise_attempts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    // the learner's own calendar day, like daily_activity
    activityDate: text("activity_date").notNull(),
    skill: text("skill", { enum: [...SKILLS] }).notNull(),
    // where: lesson, review, reading, dictation … and the item in it
    kind: text("kind").notNull(),
    ref: text("ref").notNull().default(""),
    // grammar topic (slug) or English word the answer was about
    topic: text("topic"),
    term: text("term"),
    // written or said by the learner, not only recognised
    active: boolean("active").notNull().default(false),
    correct: boolean("correct").notNull(),
    ms: integer("ms").notNull().default(0),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    index("exercise_attempts_user_date_idx").on(t.userId, t.activityDate),
    index("exercise_attempts_user_kind_idx").on(t.userId, t.kind, t.ref),
  ]
);

/** Vocabulary notebook: own example and collection of a word. */
export const wordNotes = pgTable(
  "word_notes",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    term: text("term").notNull(),
    example: text("example").notNull().default(""),
    collection: text("collection").notNull().default(""),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("word_notes_user_term_idx").on(t.userId, t.term)]
);

export type DiaryFix = { wrong: string; right: string; why: string };

export const diaryEntries = pgTable(
  "diary_entries",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    entryDate: text("entry_date").notNull(),
    content: text("content").notNull(),
    // corrections of the optional AI; empty array: read, nothing to correct
    fixes: jsonb("fixes").$type<DiaryFix[]>(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("diary_entries_user_date_idx").on(t.userId, t.entryDate)]
);

export const userAchievements = pgTable(
  "user_achievements",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    key: text("key").notNull(),
    earnedAt: timestamp("earned_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("user_achievements_user_key_idx").on(t.userId, t.key)]
);

/** Exercises written by the AI tutor: kept only when the learner says so. */
export const aiExercises = pgTable(
  "ai_exercises",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    topic: text("topic").notNull(),
    sentence: text("sentence").notNull(),
    options: text("options").array().notNull(),
    answer: text("answer").notNull(),
    explanation: text("explanation").notNull().default(""),
    validationStatus: validationStatusEnum("validation_status")
      .notNull()
      .default("unverified"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("ai_exercises_user_sentence_idx").on(t.userId, t.sentence)]
);

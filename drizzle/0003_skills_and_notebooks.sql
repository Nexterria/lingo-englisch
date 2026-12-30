CREATE TABLE "ai_exercises" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"topic" text NOT NULL,
	"sentence" text NOT NULL,
	"options" text[] NOT NULL,
	"answer" text NOT NULL,
	"explanation" text DEFAULT '' NOT NULL,
	"validation_status" "validation_status" DEFAULT 'unverified' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diary_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"entry_date" text NOT NULL,
	"content" text NOT NULL,
	"fixes" jsonb,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"activity_date" text NOT NULL,
	"skill" text NOT NULL,
	"kind" text NOT NULL,
	"ref" text DEFAULT '' NOT NULL,
	"topic" text,
	"term" text,
	"active" boolean DEFAULT false NOT NULL,
	"correct" boolean NOT NULL,
	"ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_achievements" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"key" text NOT NULL,
	"earned_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "word_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"term" text NOT NULL,
	"example" text DEFAULT '' NOT NULL,
	"collection" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "ai_exercises_user_sentence_idx" ON "ai_exercises" USING btree ("user_id","sentence");--> statement-breakpoint
CREATE UNIQUE INDEX "diary_entries_user_date_idx" ON "diary_entries" USING btree ("user_id","entry_date");--> statement-breakpoint
CREATE INDEX "exercise_attempts_user_date_idx" ON "exercise_attempts" USING btree ("user_id","activity_date");--> statement-breakpoint
CREATE INDEX "exercise_attempts_user_kind_idx" ON "exercise_attempts" USING btree ("user_id","kind","ref");--> statement-breakpoint
CREATE UNIQUE INDEX "user_achievements_user_key_idx" ON "user_achievements" USING btree ("user_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "word_notes_user_term_idx" ON "word_notes" USING btree ("user_id","term");
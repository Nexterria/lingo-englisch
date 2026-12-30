CREATE TABLE "game_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"game" text NOT NULL,
	"topic" text DEFAULT '' NOT NULL,
	"score" integer NOT NULL,
	"won" boolean NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mission_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"mission_id" text NOT NULL,
	"messages" jsonb NOT NULL,
	"goals_done" integer[] DEFAULT '{}' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_mistakes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"wrong" text NOT NULL,
	"right" text NOT NULL,
	"why" text,
	"source" text NOT NULL,
	"ease" integer DEFAULT 2500 NOT NULL,
	"interval_days" integer DEFAULT 0 NOT NULL,
	"due_at" text NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "challenge_progress" DROP CONSTRAINT "challenge_progress_user_id_challenge_id_unique";--> statement-breakpoint
ALTER TABLE "daily_activity" DROP CONSTRAINT "daily_activity_user_id_activity_date_unique";--> statement-breakpoint
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_user_id_word_id_unique";--> statement-breakpoint
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_user_id_challenge_id_unique";--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "checked_at" timestamp;--> statement-breakpoint
ALTER TABLE "daily_activity" ADD COLUMN "uses" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "words" ADD COLUMN "taught" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "game_results_user_idx" ON "game_results" USING btree ("user_id","game");--> statement-breakpoint
CREATE INDEX "mission_runs_user_idx" ON "mission_runs" USING btree ("user_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_mistakes_user_right_idx" ON "user_mistakes" USING btree ("user_id","right");--> statement-breakpoint
CREATE UNIQUE INDEX "challenge_progress_user_challenge_idx" ON "challenge_progress" USING btree ("user_id","challenge_id");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_activity_user_date_idx" ON "daily_activity" USING btree ("user_id","activity_date");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_user_word_idx" ON "reviews" USING btree ("user_id","word_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_user_challenge_idx" ON "reviews" USING btree ("user_id","challenge_id");
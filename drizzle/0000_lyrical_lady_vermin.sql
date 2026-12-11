CREATE TYPE "public"."type" AS ENUM('SELECT', 'ASSIST', 'ORDER', 'TYPE', 'MATCH', 'LISTEN', 'LISTEN_TYPE', 'TRANSLATE');--> statement-breakpoint
CREATE TYPE "public"."validation_status" AS ENUM('needs_review', 'unverified', 'verified');--> statement-breakpoint
CREATE TABLE "challenge_options" (
	"id" serial PRIMARY KEY NOT NULL,
	"challenge_id" integer NOT NULL,
	"text" text NOT NULL,
	"correct" boolean NOT NULL,
	"image_src" text,
	"audio_src" text,
	"position" integer DEFAULT -1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "challenge_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"challenge_id" integer NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "challenge_progress_user_id_challenge_id_unique" UNIQUE("user_id","challenge_id")
);
--> statement-breakpoint
CREATE TABLE "challenges" (
	"id" serial PRIMARY KEY NOT NULL,
	"lesson_id" integer NOT NULL,
	"type" "type" NOT NULL,
	"question" text NOT NULL,
	"explanation" text,
	"part" text,
	"grammar_topic_id" integer,
	"order" integer NOT NULL,
	"source" text,
	"original_id" text,
	"validation_status" "validation_status" DEFAULT 'unverified' NOT NULL,
	"validation_notes" text,
	"imported_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_sources" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"url" text,
	"license" text NOT NULL,
	"license_url" text,
	"commercial" boolean NOT NULL,
	"generated" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"image_src" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_activity" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"activity_date" text NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"lessons" integer DEFAULT 0 NOT NULL,
	"reviews" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_activity_user_id_activity_date_unique" UNIQUE("user_id","activity_date")
);
--> statement-breakpoint
CREATE TABLE "glossary" (
	"id" serial PRIMARY KEY NOT NULL,
	"term" text NOT NULL,
	"kind" text DEFAULT 'word' NOT NULL,
	"level" text,
	"part_of_speech" text,
	"ipa" text,
	"audio_url" text,
	"meanings_fa" text[] DEFAULT '{}' NOT NULL,
	"meaning_en" text,
	"synonyms" text[] DEFAULT '{}' NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "glossary_term_unique" UNIQUE("term")
);
--> statement-breakpoint
CREATE TABLE "glossary_forms" (
	"form" text NOT NULL,
	"term" text NOT NULL,
	CONSTRAINT "glossary_forms_form_term_pk" PRIMARY KEY("form","term")
);
--> statement-breakpoint
CREATE TABLE "grammar_examples" (
	"id" serial PRIMARY KEY NOT NULL,
	"topic_id" integer NOT NULL,
	"en" text NOT NULL,
	"fa" text NOT NULL,
	"note_fa" text,
	"source" text NOT NULL,
	"original_id" text,
	"validation_status" "validation_status" DEFAULT 'unverified' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grammar_mistakes" (
	"id" serial PRIMARY KEY NOT NULL,
	"topic_id" integer NOT NULL,
	"wrong_en" text NOT NULL,
	"right_en" text NOT NULL,
	"why_fa" text NOT NULL,
	"validation_status" "validation_status" DEFAULT 'unverified' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grammar_topics" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"level" text NOT NULL,
	"title_en" text NOT NULL,
	"title_fa" text NOT NULL,
	"title_de" text NOT NULL,
	"summary_fa" text NOT NULL,
	"explanation_fa" text NOT NULL,
	"explanation_de" text,
	"source" text NOT NULL,
	"original_id" text,
	"validation_status" "validation_status" DEFAULT 'unverified' NOT NULL,
	"imported_at" timestamp DEFAULT now() NOT NULL,
	"more_url" text,
	CONSTRAINT "grammar_topics_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "lessons" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"unit_id" integer NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"word_id" integer,
	"challenge_id" integer,
	"ease" integer DEFAULT 2500 NOT NULL,
	"interval_days" integer DEFAULT 0 NOT NULL,
	"due_at" text NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"last_result" boolean,
	CONSTRAINT "reviews_user_id_word_id_unique" UNIQUE("user_id","word_id"),
	CONSTRAINT "reviews_user_id_challenge_id_unique" UNIQUE("user_id","challenge_id")
);
--> statement-breakpoint
CREATE TABLE "unit_tips" (
	"id" serial PRIMARY KEY NOT NULL,
	"level" text NOT NULL,
	"unit_name" text NOT NULL,
	"title_fa" text NOT NULL,
	"body_fa" text NOT NULL,
	"example_en" text NOT NULL,
	"example_fa" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "units" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"level" text DEFAULT 'A1' NOT NULL,
	"icon" text,
	"course_id" integer NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_progress" (
	"user_id" text PRIMARY KEY NOT NULL,
	"user_name" text DEFAULT 'User' NOT NULL,
	"user_image_src" text DEFAULT '/en.svg' NOT NULL,
	"active_course_id" integer,
	"hearts" integer DEFAULT 5 NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"daily_goal" integer DEFAULT 20 NOT NULL,
	"last_lesson_id" integer
);
--> statement-breakpoint
CREATE TABLE "words" (
	"id" serial PRIMARY KEY NOT NULL,
	"english" text NOT NULL,
	"level" text NOT NULL,
	"category" text,
	"part_of_speech" text,
	"ipa" text,
	"audio_url" text,
	"meaning_fa" text,
	"definition_en" text,
	"example_en" text,
	"example_fa" text,
	"emoji" text,
	"source" text NOT NULL,
	"original_id" text,
	"validation_status" "validation_status" DEFAULT 'unverified' NOT NULL,
	"imported_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "words_english_unique" UNIQUE("english")
);
--> statement-breakpoint
ALTER TABLE "challenge_options" ADD CONSTRAINT "challenge_options_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_progress" ADD CONSTRAINT "challenge_progress_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_grammar_topic_id_grammar_topics_id_fk" FOREIGN KEY ("grammar_topic_id") REFERENCES "public"."grammar_topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_source_content_sources_key_fk" FOREIGN KEY ("source") REFERENCES "public"."content_sources"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_activity" ADD CONSTRAINT "daily_activity_user_id_user_progress_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_progress"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_examples" ADD CONSTRAINT "grammar_examples_topic_id_grammar_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."grammar_topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_mistakes" ADD CONSTRAINT "grammar_mistakes_topic_id_grammar_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."grammar_topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_topics" ADD CONSTRAINT "grammar_topics_source_content_sources_key_fk" FOREIGN KEY ("source") REFERENCES "public"."content_sources"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_word_id_words_id_fk" FOREIGN KEY ("word_id") REFERENCES "public"."words"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "units" ADD CONSTRAINT "units_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_progress" ADD CONSTRAINT "user_progress_active_course_id_courses_id_fk" FOREIGN KEY ("active_course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_progress" ADD CONSTRAINT "user_progress_last_lesson_id_lessons_id_fk" FOREIGN KEY ("last_lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;
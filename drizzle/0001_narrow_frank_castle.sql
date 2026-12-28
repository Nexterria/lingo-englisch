CREATE TABLE "ai_pauses" (
	"key" text PRIMARY KEY NOT NULL,
	"until" timestamp NOT NULL,
	"strikes" integer DEFAULT 0 NOT NULL,
	"kind" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"mode" text NOT NULL,
	"status" text DEFAULT 'done' NOT NULL,
	"provider" text,
	"error" text,
	"error_kind" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "chat_messages_user_idx" ON "chat_messages" USING btree ("user_id","id");
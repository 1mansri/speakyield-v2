-- farmers gains required columns (created_via; village_id becomes required). No code wrote farmers before B3 (Phase 3
-- was never built), so the table is empty; stop with a clear message if it is not.
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "farmers") THEN RAISE EXCEPTION 'farmers has rows: back them up and clear the table before migration 0006'; END IF; END $$;--> statement-breakpoint
CREATE TABLE "agent_calls" (
	"id" uuid PRIMARY KEY NOT NULL,
	"interaction_id" text NOT NULL,
	"direction" text NOT NULL,
	"role" text NOT NULL,
	"actor_id" uuid,
	"started_at" timestamp with time zone NOT NULL,
	"duration_s" integer NOT NULL,
	"transcript" jsonb,
	"number_check" text DEFAULT 'not_checked' NOT NULL,
	"mismatches" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_calls_interactionId_unique" UNIQUE("interaction_id"),
	CONSTRAINT "agent_calls_direction" CHECK ("agent_calls"."direction" in ('inbound', 'outbound')),
	CONSTRAINT "agent_calls_role" CHECK ("agent_calls"."role" in ('farmer', 'buyer', 'partner', 'unknown')),
	CONSTRAINT "agent_calls_number_check" CHECK ("agent_calls"."number_check" in ('ok', 'mismatch', 'not_checked'))
);
--> statement-breakpoint
CREATE TABLE "agent_tool_calls" (
	"id" uuid PRIMARY KEY NOT NULL,
	"interaction_id" text NOT NULL,
	"tool" text NOT NULL,
	"request" jsonb NOT NULL,
	"reply" jsonb NOT NULL,
	"ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pending_confirmations" (
	"token" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"actor_kind" text NOT NULL,
	"actor_id" uuid NOT NULL,
	"payload" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pending_confirmations_kind" CHECK ("pending_confirmations"."kind" in ('offer_change'))
);
--> statement-breakpoint
CREATE TABLE "phone_confirmations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"phone" text NOT NULL,
	"phone_hash" text NOT NULL,
	"registration" jsonb NOT NULL,
	"attempt_id" text,
	"status" text DEFAULT 'calling' NOT NULL,
	"farmer_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phone_confirmations_attemptId_unique" UNIQUE("attempt_id"),
	CONSTRAINT "phone_confirmations_status" CHECK ("phone_confirmations"."status" in ('calling', 'confirmed', 'failed', 'expired'))
);
--> statement-breakpoint
ALTER TABLE "farmers" ALTER COLUMN "village_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "farmers" ADD COLUMN "crop_ids" smallint[] DEFAULT '{}'::smallint[] NOT NULL;--> statement-breakpoint
ALTER TABLE "farmers" ADD COLUMN "name_spoken" text;--> statement-breakpoint
ALTER TABLE "farmers" ADD COLUMN "created_via" text NOT NULL;--> statement-breakpoint
ALTER TABLE "farmers" ADD COLUMN "verified_via" text;--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "disowned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "phone_confirmations" ADD CONSTRAINT "phone_confirmations_farmer_id_farmers_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."farmers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_calls_started_idx" ON "agent_calls" USING btree ("started_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "agent_tool_calls_interaction_idx" ON "agent_tool_calls" USING btree ("interaction_id","created_at");--> statement-breakpoint
CREATE INDEX "phone_confirmations_hash_created_idx" ON "phone_confirmations" USING btree ("phone_hash","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_created_via" CHECK ("farmers"."created_via" in ('call', 'web'));--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_verified_via" CHECK ("farmers"."verified_via" is null or "farmers"."verified_via" in ('caller_id', 'agent_call'));
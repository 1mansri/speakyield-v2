-- buyers gains required columns (phone_hash, receiving_market_id). No code wrote buyers before B1 (Phase 3 was
-- never built), so the table is empty; stop with a clear message if it is not.
DO $$ BEGIN IF EXISTS (SELECT 1 FROM "buyers") THEN RAISE EXCEPTION 'buyers has rows: back them up and clear the table before migration 0004'; END IF; END $$;--> statement-breakpoint
CREATE TYPE "public"."consent_subject" AS ENUM('farmer', 'buyer', 'partner');--> statement-breakpoint
CREATE TYPE "public"."vehicle" AS ENUM('motorcycle', 'e_rickshaw', 'auto', 'pickup', 'tractor', 'truck');--> statement-breakpoint
CREATE TABLE "consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_kind" "consent_subject" NOT NULL,
	"subject_id" uuid NOT NULL,
	"notice_version" text NOT NULL,
	"channel" "channel" NOT NULL,
	"call_interaction_id" text,
	"given_at" timestamp with time zone NOT NULL,
	CONSTRAINT "consents_subject_notice" UNIQUE("subject_kind","subject_id","notice_version")
);
--> statement-breakpoint
CREATE TABLE "delivery_partners" (
	"id" uuid PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"phone_hash" text NOT NULL,
	"vehicle" "vehicle" NOT NULL,
	"capacity_kg" integer NOT NULL,
	"service_village_ids" smallint[] NOT NULL,
	"status" "buyer_status" DEFAULT 'pending' NOT NULL,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delivery_partners_clerkUserId_unique" UNIQUE("clerk_user_id"),
	CONSTRAINT "delivery_partners_phoneHash_unique" UNIQUE("phone_hash"),
	CONSTRAINT "delivery_partners_capacity_range" CHECK ("delivery_partners"."capacity_kg" between 50 and 20000)
);
--> statement-breakpoint
ALTER TABLE "buyers" ADD COLUMN "phone_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "buyers" ADD COLUMN "receiving_market_id" smallint NOT NULL;--> statement-breakpoint
CREATE INDEX "delivery_partners_status_created_idx" ON "delivery_partners" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "buyers" ADD CONSTRAINT "buyers_receiving_market_id_markets_id_fk" FOREIGN KEY ("receiving_market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "buyers_status_created_idx" ON "buyers" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "buyers" ADD CONSTRAINT "buyers_phoneHash_unique" UNIQUE("phone_hash");
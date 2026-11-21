CREATE TYPE "public"."offer_status" AS ENUM('live', 'replaced', 'withdrawn', 'expired');--> statement-breakpoint
CREATE TABLE "offers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"buyer_id" uuid NOT NULL,
	"crop_id" smallint NOT NULL,
	"price_paise_per_qtl" integer NOT NULL,
	"deductions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"min_kg" integer NOT NULL,
	"max_kg" integer NOT NULL,
	"pickup_village_ids" smallint[] NOT NULL,
	"buyer_collects" boolean NOT NULL,
	"valid_until" timestamp with time zone NOT NULL,
	"status" "offer_status" DEFAULT 'live' NOT NULL,
	"set_via" text NOT NULL,
	"set_call_interaction_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "offers_price_positive" CHECK ("offers"."price_paise_per_qtl" > 0),
	CONSTRAINT "offers_quantity_range" CHECK ("offers"."min_kg" > 0 and "offers"."min_kg" <= "offers"."max_kg"),
	CONSTRAINT "offers_set_via" CHECK ("offers"."set_via" in ('web', 'call'))
);
--> statement-breakpoint
ALTER TABLE "buyers" ADD COLUMN "available" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "buyers" ADD COLUMN "available_changed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_buyer_id_buyers_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."buyers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_crop_id_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."crops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "offers_one_live_per_buyer_crop" ON "offers" USING btree ("buyer_id","crop_id") WHERE "offers"."status" = 'live';--> statement-breakpoint
CREATE INDEX "offers_crop_status_valid_idx" ON "offers" USING btree ("crop_id","status","valid_until");
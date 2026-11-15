CREATE TYPE "public"."buyer_status" AS ENUM('pending', 'approved', 'blocked');--> statement-breakpoint
CREATE TYPE "public"."channel" AS ENUM('web', 'whatsapp', 'call');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('open', 'interest', 'closed');--> statement-breakpoint
CREATE TYPE "public"."market_kind" AS ENUM('mandi', 'haat', 'fpo', 'village_trader');--> statement-breakpoint
CREATE TYPE "public"."price_source" AS ENUM('agmarknet', 'field_report');--> statement-breakpoint
CREATE TYPE "public"."script_kind" AS ENUM('devanagari', 'latin');--> statement-breakpoint
CREATE TYPE "public"."turn_input" AS ENUM('voice', 'tap', 'keypad');--> statement-breakpoint
CREATE TYPE "public"."understood_by" AS ENUM('rule', 'llm', 'none');--> statement-breakpoint
CREATE TYPE "public"."unit_display" AS ENUM('kg', 'quintal');--> statement-breakpoint
CREATE TABLE "buyers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"name" text NOT NULL,
	"town" text NOT NULL,
	"phone" text NOT NULL,
	"crops" smallint[] DEFAULT '{}'::smallint[] NOT NULL,
	"gstin" text,
	"status" "buyer_status" DEFAULT 'pending' NOT NULL,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "buyers_clerkUserId_unique" UNIQUE("clerk_user_id")
);
--> statement-breakpoint
CREATE TABLE "crop_aliases" (
	"crop_id" smallint NOT NULL,
	"alias" text NOT NULL,
	"script" "script_kind" NOT NULL,
	CONSTRAINT "crop_aliases_crop_id_alias_pk" PRIMARY KEY("crop_id","alias")
);
--> statement-breakpoint
CREATE TABLE "crops" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "crops_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name_hi" text NOT NULL,
	"name_en" text NOT NULL,
	"agmarknet_name" text NOT NULL,
	"unit_display" "unit_display" NOT NULL,
	"photo" text,
	CONSTRAINT "crops_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "farmers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"phone" text NOT NULL,
	"phone_hash" text NOT NULL,
	"village_id" smallint,
	"phone_verified" boolean DEFAULT false NOT NULL,
	"consent_notice_version" text NOT NULL,
	"consent_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "farmers_phoneHash_unique" UNIQUE("phone_hash")
);
--> statement-breakpoint
CREATE TABLE "listing_interests" (
	"listing_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listing_interests_listing_id_buyer_id_pk" PRIMARY KEY("listing_id","buyer_id")
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"farmer_id" uuid NOT NULL,
	"session_id" text,
	"crop_id" smallint NOT NULL,
	"quantity_kg" integer NOT NULL,
	"village_id" smallint NOT NULL,
	"asking_paise_per_qtl" integer,
	"status" "listing_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listings_quantity_positive" CHECK ("listings"."quantity_kg" > 0),
	CONSTRAINT "listings_asking_positive" CHECK ("listings"."asking_paise_per_qtl" is null or "listings"."asking_paise_per_qtl" > 0)
);
--> statement-breakpoint
CREATE TABLE "market_distances" (
	"village_id" smallint NOT NULL,
	"market_id" smallint NOT NULL,
	"road_km" double precision NOT NULL,
	"computed_with" text NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "market_distances_village_id_market_id_pk" PRIMARY KEY("village_id","market_id"),
	CONSTRAINT "market_distances_positive" CHECK ("market_distances"."road_km" >= 0)
);
--> statement-breakpoint
CREATE TABLE "markets" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "markets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name_hi" text NOT NULL,
	"name_en" text NOT NULL,
	"agmarknet_market" text,
	"district" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"kind" "market_kind" NOT NULL,
	"fee_bps" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "markets_slug_unique" UNIQUE("slug"),
	CONSTRAINT "markets_agmarknet_unique" UNIQUE("district","agmarknet_market"),
	CONSTRAINT "markets_fee_bps_range" CHECK ("markets"."fee_bps" between 0 and 10000)
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "prices_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"crop_id" smallint NOT NULL,
	"market_id" smallint NOT NULL,
	"price_date" date NOT NULL,
	"min_paise_per_qtl" integer NOT NULL,
	"max_paise_per_qtl" integer NOT NULL,
	"modal_paise_per_qtl" integer NOT NULL,
	"source" "price_source" NOT NULL,
	"source_ref" text NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	CONSTRAINT "prices_crop_market_date_source" UNIQUE("crop_id","market_id","price_date","source"),
	CONSTRAINT "prices_positive" CHECK ("prices"."min_paise_per_qtl" > 0 and "prices"."max_paise_per_qtl" > 0 and "prices"."modal_paise_per_qtl" > 0)
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"channel" "channel" DEFAULT 'web' NOT NULL,
	"is_first_visit" boolean NOT NULL,
	"village_id" smallint,
	"state" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transport_rates" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "transport_rates_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"label" text NOT NULL,
	"base_paise" integer NOT NULL,
	"paise_per_qtl_km" integer NOT NULL,
	"free_km" integer NOT NULL,
	"basis" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "transport_rates_non_negative" CHECK ("transport_rates"."base_paise" >= 0 and "transport_rates"."paise_per_qtl_km" >= 0 and "transport_rates"."free_km" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tts_cache" (
	"hash" text PRIMARY KEY NOT NULL,
	"mime" text NOT NULL,
	"blob_url" text NOT NULL,
	"text" text NOT NULL,
	"voice" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "turns" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"client_turn_id" text NOT NULL,
	"input" "turn_input" NOT NULL,
	"transcript" text,
	"intent" jsonb,
	"understood_by" "understood_by" NOT NULL,
	"timings" jsonb NOT NULL,
	"stt_vendor" text,
	"outcome" text NOT NULL,
	"response" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "turns_session_client_turn" UNIQUE("session_id","client_turn_id")
);
--> statement-breakpoint
CREATE TABLE "villages" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "villages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name_hi" text NOT NULL,
	"block" text NOT NULL,
	"district" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	CONSTRAINT "villages_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "crop_aliases" ADD CONSTRAINT "crop_aliases_crop_id_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."crops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_village_id_villages_id_fk" FOREIGN KEY ("village_id") REFERENCES "public"."villages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_interests" ADD CONSTRAINT "listing_interests_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_interests" ADD CONSTRAINT "listing_interests_buyer_id_buyers_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."buyers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_farmer_id_farmers_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."farmers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_crop_id_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."crops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_village_id_villages_id_fk" FOREIGN KEY ("village_id") REFERENCES "public"."villages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_distances" ADD CONSTRAINT "market_distances_village_id_villages_id_fk" FOREIGN KEY ("village_id") REFERENCES "public"."villages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_distances" ADD CONSTRAINT "market_distances_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_crop_id_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."crops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_village_id_villages_id_fk" FOREIGN KEY ("village_id") REFERENCES "public"."villages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turns" ADD CONSTRAINT "turns_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listings_status_created_idx" ON "listings" USING btree ("status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "market_distances_village_idx" ON "market_distances" USING btree ("village_id");--> statement-breakpoint
CREATE INDEX "prices_crop_market_date_idx" ON "prices" USING btree ("crop_id","market_id","price_date" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "transport_rates_one_active" ON "transport_rates" USING btree ("active") WHERE "transport_rates"."active";--> statement-breakpoint
CREATE INDEX "turns_session_created_idx" ON "turns" USING btree ("session_id","created_at");
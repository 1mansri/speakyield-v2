ALTER TABLE "prices" ADD COLUMN "first_seen_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "prices" SET "first_seen_at" = "fetched_at";

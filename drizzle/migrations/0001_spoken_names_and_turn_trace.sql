-- Phase 0 review fixes. Existing markets get their written name as a first spoken name, then
-- `pnpm db:seed` sets the real spoken names (drizzle/reference-data.ts).
ALTER TABLE "markets" ADD COLUMN "spoken_name_hi" text;--> statement-breakpoint
UPDATE "markets" SET "spoken_name_hi" = regexp_replace("name_hi", '\s*\(.*\)\s*', '', 'g');--> statement-breakpoint
ALTER TABLE "markets" ALTER COLUMN "spoken_name_hi" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "turns" ADD COLUMN "trace" jsonb DEFAULT '[]'::jsonb NOT NULL;

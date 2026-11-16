CREATE TABLE "early_access_requests" (
	"request_id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"contact_kind" text NOT NULL,
	"contact" text NOT NULL,
	"role" text NOT NULL,
	"interests" text[] DEFAULT '{}'::text[] NOT NULL,
	"message" text,
	"language" text NOT NULL,
	"sender_key" text NOT NULL,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"delivered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "early_access_contact_kind" CHECK ("early_access_requests"."contact_kind" in ('phone', 'email')),
	CONSTRAINT "early_access_language" CHECK ("early_access_requests"."language" in ('hi', 'en'))
);
--> statement-breakpoint
CREATE INDEX "early_access_sender_idx" ON "early_access_requests" USING btree ("sender_key","created_at");--> statement-breakpoint
CREATE INDEX "early_access_pending_idx" ON "early_access_requests" USING btree ("created_at") WHERE "early_access_requests"."delivered_at" is null;
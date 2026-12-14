ALTER TABLE "applications" ADD COLUMN "decision_shared_at" timestamp with time zone;--> statement-breakpoint
-- Anyone rejected and already replied to has been told.
UPDATE "applications" SET "decision_shared_at" = "last_contacted_at" WHERE "stage" = 'rejected' AND "reply_due_at" IS NULL AND "last_contacted_at" IS NOT NULL;

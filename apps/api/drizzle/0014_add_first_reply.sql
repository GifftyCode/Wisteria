ALTER TABLE "applications" ADD COLUMN "first_replied_at" timestamp with time zone;--> statement-breakpoint
-- Replies made before this column existed: the first message sent, or failing that the last recorded contact.
UPDATE "applications" SET "first_replied_at" = coalesce(
  (SELECT min("created_at") FROM "candidate_messages" WHERE "application_id" = "applications"."id"),
  "last_contacted_at"
);

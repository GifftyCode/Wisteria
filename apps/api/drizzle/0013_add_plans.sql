CREATE TYPE "public"."plan" AS ENUM('trial', 'starter', 'growth', 'business', 'agency', 'enterprise');--> statement-breakpoint
ALTER TABLE "organisations" ADD COLUMN "plan" "plan" DEFAULT 'trial' NOT NULL;--> statement-breakpoint
ALTER TABLE "organisations" ADD COLUMN "trial_ends_at" timestamp with time zone DEFAULT now() + interval '14 days' NOT NULL;
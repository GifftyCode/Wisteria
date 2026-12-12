CREATE TYPE "public"."employment_type" AS ENUM('full_time', 'part_time', 'contract', 'internship', 'temporary', 'freelance');--> statement-breakpoint
CREATE TYPE "public"."experience_level" AS ENUM('entry', 'mid', 'senior', 'lead');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('draft', 'published', 'closed');--> statement-breakpoint
CREATE TYPE "public"."salary_period" AS ENUM('month', 'year');--> statement-breakpoint
CREATE TYPE "public"."work_arrangement" AS ENUM('on_site', 'remote', 'hybrid');--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"title" text NOT NULL,
	"department" text,
	"employment_type" "employment_type" NOT NULL,
	"work_arrangement" "work_arrangement" NOT NULL,
	"experience_level" "experience_level" NOT NULL,
	"country" text,
	"city" text,
	"salary_min" bigint,
	"salary_max" bigint,
	"currency" text NOT NULL,
	"salary_period" "salary_period" NOT NULL,
	"description" text NOT NULL,
	"requirements" text[] NOT NULL,
	"positions" integer NOT NULL,
	"closes_on" date,
	"status" "job_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "jobs_organisation_id_idx" ON "jobs" USING btree ("organisation_id","created_at");
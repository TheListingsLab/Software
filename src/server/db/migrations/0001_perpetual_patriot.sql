CREATE TYPE "public"."organization_type" AS ENUM('brokerage', 'partner', 'vendor', 'other');--> statement-breakpoint
CREATE TYPE "public"."person_type" AS ENUM('contact', 'lead', 'member', 'team', 'alumni');--> statement-breakpoint
CREATE TYPE "public"."pipeline_stage" AS ENUM('new', 'discovery', 'strategy', 'enrollment', 'closed_won', 'closed_lost', 'nurture');--> statement-breakpoint
CREATE TYPE "public"."enrollment_status" AS ENUM('pending', 'active', 'paused', 'churned', 'completed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."program_tier" AS ENUM('starter', 'core', 'elite', 'mastermind');--> statement-breakpoint
CREATE TYPE "public"."call_objection" AS ENUM('none', 'price', 'timing', 'spouse', 'fit', 'competitor', 'ghosted', 'other');--> statement-breakpoint
CREATE TYPE "public"."call_outcome" AS ENUM('scheduled', 'no_show', 'rescheduled', 'booked_strategy', 'booked_enrollment', 'closed_won', 'closed_lost', 'nurture', 'completed');--> statement-breakpoint
CREATE TYPE "public"."call_type" AS ENUM('discovery', 'strategy', 'enrollment', 'coaching', 'follow_up', 'other');--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" "organization_type" DEFAULT 'brokerage' NOT NULL,
	"website" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "person_type" DEFAULT 'lead' NOT NULL,
	"pipeline_stage" "pipeline_stage" DEFAULT 'new' NOT NULL,
	"first_name" text,
	"last_name" text,
	"display_name" text NOT NULL,
	"email" text,
	"phone" text,
	"source" text,
	"source_detail" text,
	"organization_id" uuid,
	"owner_id" uuid,
	"notes" text,
	"external_ids" jsonb,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"person_id" uuid NOT NULL,
	"program_id" uuid NOT NULL,
	"status" "enrollment_status" DEFAULT 'pending' NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"churn_reason" text,
	"mrr_cents" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"tier" "program_tier" DEFAULT 'core' NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "programs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"person_id" uuid NOT NULL,
	"type" "call_type" NOT NULL,
	"outcome" "call_outcome" DEFAULT 'scheduled' NOT NULL,
	"objection" "call_objection" DEFAULT 'none' NOT NULL,
	"intent_rating" integer,
	"scheduled_at" timestamp with time zone,
	"occurred_at" timestamp with time zone,
	"duration_seconds" integer,
	"setter_id" uuid,
	"closer_id" uuid,
	"notes" text,
	"recording_url" text,
	"source" text,
	"external_ids" jsonb,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_owner_id_app_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."app_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_setter_id_app_users_id_fk" FOREIGN KEY ("setter_id") REFERENCES "public"."app_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_closer_id_app_users_id_fk" FOREIGN KEY ("closer_id") REFERENCES "public"."app_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_created_by_id_app_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."app_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "people_email_idx" ON "people" USING btree ("email");--> statement-breakpoint
CREATE INDEX "people_owner_idx" ON "people" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "people_stage_idx" ON "people" USING btree ("pipeline_stage");--> statement-breakpoint
CREATE INDEX "people_type_idx" ON "people" USING btree ("type");--> statement-breakpoint
CREATE INDEX "enrollments_person_idx" ON "enrollments" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "enrollments_program_idx" ON "enrollments" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "enrollments_status_idx" ON "enrollments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "calls_person_idx" ON "calls" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "calls_setter_idx" ON "calls" USING btree ("setter_id");--> statement-breakpoint
CREATE INDEX "calls_closer_idx" ON "calls" USING btree ("closer_id");--> statement-breakpoint
CREATE INDEX "calls_type_idx" ON "calls" USING btree ("type");--> statement-breakpoint
CREATE INDEX "calls_outcome_idx" ON "calls" USING btree ("outcome");--> statement-breakpoint
CREATE INDEX "calls_occurred_at_idx" ON "calls" USING btree ("occurred_at");
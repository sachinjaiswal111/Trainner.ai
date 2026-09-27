CREATE TYPE "public"."account_status" AS ENUM('active', 'inactive', 'suspended', 'deactivated');--> statement-breakpoint
CREATE TYPE "public"."application_status" AS ENUM('not_required', 'submitted', 'in_review', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."contact_type" AS ENUM('email', 'phone');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female', 'other', 'prefer_not');--> statement-breakpoint
CREATE TYPE "public"."language_proficiency" AS ENUM('low', 'basic', 'proficient');--> statement-breakpoint
CREATE TYPE "public"."onboarding_path" AS ENUM('sales_led', 'self_serve');--> statement-breakpoint
CREATE TYPE "public"."otp_purpose" AS ENUM('password_set', 'password_reset');--> statement-breakpoint
CREATE TYPE "public"."role_category" AS ENUM('industry', 'training', 'academic', 'other');--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"is_trainer" boolean DEFAULT false NOT NULL,
	"is_buyer" boolean DEFAULT false NOT NULL,
	"email" text,
	"phone" text,
	"password" text,
	"trainer_account_status" "account_status",
	"buyer_account_status" "account_status",
	"avatar_url" text,
	"token_version" integer DEFAULT 0 NOT NULL,
	"phone_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_users_email" UNIQUE("email"),
	CONSTRAINT "uq_users_phone" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "admin_roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_admin_roles_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"role_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_admins_email" UNIQUE("email"),
	CONSTRAINT "uq_admins_user_id" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "auth_otps" (
	"id" serial PRIMARY KEY NOT NULL,
	"phone" text NOT NULL,
	"purpose" "otp_purpose" NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enum_cities" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"state_id" integer NOT NULL,
	"lat" integer NOT NULL,
	"long" integer NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_cities_name" UNIQUE("name"),
	CONSTRAINT "uq_enum_cities_normalized_name" UNIQUE("normalized_name")
);
--> statement-breakpoint
CREATE TABLE "strict_enum_countries" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_strict_enum_countries_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "strict_enum_states" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"country_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enum_certifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_certifications_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_companies" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_companies_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_company_sectors" (
	"id" serial PRIMARY KEY NOT NULL,
	"company_id" integer NOT NULL,
	"sector_id" integer NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enum_degree_types" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_degree_types_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_designations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_designations_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_fields_of_study" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_fields_of_study_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_institutions" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_institutions_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_issuers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo_url" text,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_issuers_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_languages" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_languages_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_profile_link_type" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_profile_link_type_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_skills_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "enum_specializations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_specializations_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "strict_enum_delivery_modes" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_strict_enum_delivery_modes_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "strict_enum_employment_types" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_strict_enum_employment_types_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "strict_enum_sectors" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_strict_enum_sectors_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "strict_enum_url_material_type" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_strict_enum_url_material_type_name" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "trainers" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"slug" text,
	"first_name" text NOT NULL,
	"middle_name" text,
	"last_name" text,
	"headline" text,
	"gender" "gender",
	"date_of_birth" date,
	"whatsapp_number" text,
	"whatsapp_same_as_phone" boolean DEFAULT false NOT NULL,
	"onboarding_path" "onboarding_path" NOT NULL,
	"application_status" "application_status" NOT NULL,
	"is_claimed" boolean DEFAULT false NOT NULL,
	"claimed_at" timestamp with time zone,
	"is_live" boolean DEFAULT false NOT NULL,
	"is_trainerrs_verified" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"verified_by_user_id" integer,
	"identity_verified" boolean DEFAULT false NOT NULL,
	"created_by_user_id" integer,
	"source_resume_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_active_at" timestamp with time zone,
	CONSTRAINT "uq_trainers_slug" UNIQUE("slug"),
	CONSTRAINT "uq_trainers_whatsapp_number" UNIQUE("whatsapp_number")
);
--> statement-breakpoint
CREATE TABLE "trainer_achievements" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"date_of_achievement" date,
	"url" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_certifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"certification_id" integer NOT NULL,
	"issuer_id" integer NOT NULL,
	"issue_date" date NOT NULL,
	"expiry_date" date,
	"does_expire" boolean NOT NULL,
	"url" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_educations" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"degree_type_id" integer NOT NULL,
	"field_of_study_id" integer NOT NULL,
	"specialization_id" integer,
	"institution_id" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"is_ongoing" boolean NOT NULL,
	"percentage" numeric,
	"display_order" integer DEFAULT 0 NOT NULL,
	"certificate_url" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_experience_proofs" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"proof_type" text NOT NULL,
	"title" text,
	"issuing_organization" text,
	"url" text NOT NULL,
	"description" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"verified_by_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_references" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"name" text NOT NULL,
	"designation" text,
	"institution" text,
	"linkedin_url" text,
	"email" text,
	"phone" text,
	"relationship" text,
	"is_contactable" boolean NOT NULL,
	"verification_status" text NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_trainings_delivered" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"is_delivered_at_institute" boolean NOT NULL,
	"is_delivered_at_company" boolean NOT NULL,
	"institution_id" integer,
	"company_id" integer,
	"title" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"is_ongoing" boolean NOT NULL,
	"mode_id" integer NOT NULL,
	"description" text,
	"number_of_students" integer NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_trainings_delivered_urls" (
	"id" serial PRIMARY KEY NOT NULL,
	"training_delivery_id" integer NOT NULL,
	"url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_work_experiences" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"company_id" integer NOT NULL,
	"designation_id" integer NOT NULL,
	"role_category" "role_category" NOT NULL,
	"employment_type_id" integer NOT NULL,
	"city_id" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"is_ongoing" boolean NOT NULL,
	"description" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"certificate_url" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_achievement_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_achievement_id" integer NOT NULL,
	"trainer_skill_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_certification_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"certification_id" integer NOT NULL,
	"trainer_skill_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_educational_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"education_id" integer NOT NULL,
	"trainer_skill_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"skill_id" integer NOT NULL,
	"proficiency_level" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_trainer_skills_proficiency_level" CHECK ("trainer_skills"."proficiency_level" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "trainer_training_topics" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"trainer_skill_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_work_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"work_experience_id" integer NOT NULL,
	"trainer_skill_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_audiences" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"audience_level" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_contact_details" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"type" "contact_type" NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_demo_materials" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"material_type_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_expected_compensation" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"per_hour" numeric,
	"per_day" numeric,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_trainer_expected_compensation_trainer_id" UNIQUE("trainer_id")
);
--> statement-breakpoint
CREATE TABLE "trainer_languages_instruction" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"language_id" integer NOT NULL,
	"proficiency_level" "language_proficiency",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_languages_spoken" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"language_id" integer NOT NULL,
	"proficiency_level" "language_proficiency",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_profile_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"url" text NOT NULL,
	"profile_link_type_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_resume_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"url" text NOT NULL,
	"is_current" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"total_sessions_delivered" integer,
	"total_students_trained" integer,
	"stats_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_trainer_stats_trainer_id" UNIQUE("trainer_id")
);
--> statement-breakpoint
CREATE TABLE "trainer_availability_slots" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"city_id" integer NOT NULL,
	"mode_id" integer NOT NULL,
	"max_hours" integer,
	"start_time" timestamp with time zone NOT NULL,
	"end_time" timestamp with time zone NOT NULL,
	"specific_latitude" numeric,
	"specific_longitude" numeric,
	"specific_radius_in_km" numeric,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_account_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"event_type" text NOT NULL,
	"event_data" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_admin_creation_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"admin_id" integer NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainer_verification_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"verification_type" text NOT NULL,
	"status" text NOT NULL,
	"notes" text,
	"verified_by_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admins" ADD CONSTRAINT "fk_admins_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admins" ADD CONSTRAINT "fk_admins_role_id" FOREIGN KEY ("role_id") REFERENCES "public"."admin_roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_cities" ADD CONSTRAINT "fk_enum_cities_state_id" FOREIGN KEY ("state_id") REFERENCES "public"."strict_enum_states"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "strict_enum_states" ADD CONSTRAINT "fk_strict_enum_states_country_id" FOREIGN KEY ("country_id") REFERENCES "public"."strict_enum_countries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_company_sectors" ADD CONSTRAINT "fk_enum_company_sectors_company_id" FOREIGN KEY ("company_id") REFERENCES "public"."enum_companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_company_sectors" ADD CONSTRAINT "fk_enum_company_sectors_sector_id" FOREIGN KEY ("sector_id") REFERENCES "public"."strict_enum_sectors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "fk_trainers_user_id" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "fk_trainers_verified_by_user_id" FOREIGN KEY ("verified_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "fk_trainers_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_achievements" ADD CONSTRAINT "fk_trainer_achievements_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_certifications" ADD CONSTRAINT "fk_trainer_certifications_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_certifications" ADD CONSTRAINT "fk_trainer_certifications_certification_id" FOREIGN KEY ("certification_id") REFERENCES "public"."enum_certifications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_certifications" ADD CONSTRAINT "fk_trainer_certifications_issuer_id" FOREIGN KEY ("issuer_id") REFERENCES "public"."enum_issuers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD CONSTRAINT "fk_trainer_educations_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD CONSTRAINT "fk_trainer_educations_degree_type_id" FOREIGN KEY ("degree_type_id") REFERENCES "public"."enum_degree_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD CONSTRAINT "fk_trainer_educations_field_of_study_id" FOREIGN KEY ("field_of_study_id") REFERENCES "public"."enum_fields_of_study"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD CONSTRAINT "fk_trainer_educations_specialization_id" FOREIGN KEY ("specialization_id") REFERENCES "public"."enum_specializations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD CONSTRAINT "fk_trainer_educations_institution_id" FOREIGN KEY ("institution_id") REFERENCES "public"."enum_institutions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_experience_proofs" ADD CONSTRAINT "fk_trainer_experience_proofs_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_experience_proofs" ADD CONSTRAINT "fk_trainer_experience_proofs_verified_by_user_id" FOREIGN KEY ("verified_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_references" ADD CONSTRAINT "fk_trainer_references_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_trainings_delivered" ADD CONSTRAINT "fk_trainer_trainings_delivered_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_trainings_delivered" ADD CONSTRAINT "fk_trainer_trainings_delivered_institution_id" FOREIGN KEY ("institution_id") REFERENCES "public"."enum_institutions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_trainings_delivered" ADD CONSTRAINT "fk_trainer_trainings_delivered_company_id" FOREIGN KEY ("company_id") REFERENCES "public"."enum_companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_trainings_delivered" ADD CONSTRAINT "fk_trainer_trainings_delivered_mode_id" FOREIGN KEY ("mode_id") REFERENCES "public"."strict_enum_delivery_modes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_trainings_delivered_urls" ADD CONSTRAINT "fk_trainer_trainings_delivered_urls_training_delivery_id" FOREIGN KEY ("training_delivery_id") REFERENCES "public"."trainer_trainings_delivered"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_experiences" ADD CONSTRAINT "fk_trainer_work_experiences_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_experiences" ADD CONSTRAINT "fk_trainer_work_experiences_company_id" FOREIGN KEY ("company_id") REFERENCES "public"."enum_companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_experiences" ADD CONSTRAINT "fk_trainer_work_experiences_designation_id" FOREIGN KEY ("designation_id") REFERENCES "public"."enum_designations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_experiences" ADD CONSTRAINT "fk_trainer_work_experiences_employment_type_id" FOREIGN KEY ("employment_type_id") REFERENCES "public"."strict_enum_employment_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_experiences" ADD CONSTRAINT "fk_trainer_work_experiences_city_id" FOREIGN KEY ("city_id") REFERENCES "public"."enum_cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_achievement_skills" ADD CONSTRAINT "fk_trainer_achievement_skills_trainer_achievement_id" FOREIGN KEY ("trainer_achievement_id") REFERENCES "public"."trainer_achievements"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_achievement_skills" ADD CONSTRAINT "fk_trainer_achievement_skills_trainer_skill_id" FOREIGN KEY ("trainer_skill_id") REFERENCES "public"."trainer_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" ADD CONSTRAINT "fk_trainer_certification_skills_certification_id" FOREIGN KEY ("certification_id") REFERENCES "public"."trainer_certifications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" ADD CONSTRAINT "fk_trainer_certification_skills_trainer_skill_id" FOREIGN KEY ("trainer_skill_id") REFERENCES "public"."trainer_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" ADD CONSTRAINT "fk_trainer_educational_skills_education_id" FOREIGN KEY ("education_id") REFERENCES "public"."trainer_educations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" ADD CONSTRAINT "fk_trainer_educational_skills_trainer_skill_id" FOREIGN KEY ("trainer_skill_id") REFERENCES "public"."trainer_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_skills" ADD CONSTRAINT "fk_trainer_skills_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_skills" ADD CONSTRAINT "fk_trainer_skills_skill_id" FOREIGN KEY ("skill_id") REFERENCES "public"."enum_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_training_topics" ADD CONSTRAINT "fk_trainer_training_topics_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_training_topics" ADD CONSTRAINT "fk_trainer_training_topics_trainer_skill_id" FOREIGN KEY ("trainer_skill_id") REFERENCES "public"."trainer_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_skills" ADD CONSTRAINT "fk_trainer_work_skills_work_experience_id" FOREIGN KEY ("work_experience_id") REFERENCES "public"."trainer_work_experiences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_skills" ADD CONSTRAINT "fk_trainer_work_skills_trainer_skill_id" FOREIGN KEY ("trainer_skill_id") REFERENCES "public"."trainer_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_audiences" ADD CONSTRAINT "fk_trainer_audiences_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_contact_details" ADD CONSTRAINT "fk_trainer_contact_details_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_demo_materials" ADD CONSTRAINT "fk_trainer_demo_materials_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_demo_materials" ADD CONSTRAINT "fk_trainer_demo_materials_material_type_id" FOREIGN KEY ("material_type_id") REFERENCES "public"."strict_enum_url_material_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_expected_compensation" ADD CONSTRAINT "fk_trainer_expected_compensation_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_languages_instruction" ADD CONSTRAINT "fk_trainer_languages_instruction_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_languages_instruction" ADD CONSTRAINT "fk_trainer_languages_instruction_language_id" FOREIGN KEY ("language_id") REFERENCES "public"."enum_languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_languages_spoken" ADD CONSTRAINT "fk_trainer_languages_spoken_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_languages_spoken" ADD CONSTRAINT "fk_trainer_languages_spoken_language_id" FOREIGN KEY ("language_id") REFERENCES "public"."enum_languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_profile_links" ADD CONSTRAINT "fk_trainer_profile_links_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_profile_links" ADD CONSTRAINT "fk_trainer_profile_links_profile_link_type_id" FOREIGN KEY ("profile_link_type_id") REFERENCES "public"."enum_profile_link_type"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_resume_links" ADD CONSTRAINT "fk_trainer_resume_links_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_stats" ADD CONSTRAINT "fk_trainer_stats_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_availability_slots" ADD CONSTRAINT "fk_trainer_availability_slots_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_availability_slots" ADD CONSTRAINT "fk_trainer_availability_slots_city_id" FOREIGN KEY ("city_id") REFERENCES "public"."enum_cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_availability_slots" ADD CONSTRAINT "fk_trainer_availability_slots_mode_id" FOREIGN KEY ("mode_id") REFERENCES "public"."strict_enum_delivery_modes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_account_logs" ADD CONSTRAINT "fk_trainer_account_logs_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_admin_creation_logs" ADD CONSTRAINT "fk_trainer_admin_creation_logs_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_admin_creation_logs" ADD CONSTRAINT "fk_trainer_admin_creation_logs_admin_id" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_verification_logs" ADD CONSTRAINT "fk_trainer_verification_logs_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_verification_logs" ADD CONSTRAINT "fk_trainer_verification_logs_verified_by_user_id" FOREIGN KEY ("verified_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_admins_role_id" ON "admins" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "idx_auth_otps_phone_purpose_created_at" ON "auth_otps" USING btree ("phone","purpose","created_at");--> statement-breakpoint
CREATE INDEX "idx_enum_cities_state_id" ON "enum_cities" USING btree ("state_id");--> statement-breakpoint
CREATE INDEX "idx_strict_enum_states_country_id" ON "strict_enum_states" USING btree ("country_id");--> statement-breakpoint
CREATE INDEX "idx_enum_company_sectors_company_id" ON "enum_company_sectors" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "idx_enum_company_sectors_sector_id" ON "enum_company_sectors" USING btree ("sector_id");--> statement-breakpoint
CREATE INDEX "idx_trainers_verified_by_user_id" ON "trainers" USING btree ("verified_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_trainers_created_by_user_id" ON "trainers" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_achievements_trainer_id" ON "trainer_achievements" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_certifications_trainer_id" ON "trainer_certifications" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_certifications_certification_id" ON "trainer_certifications" USING btree ("certification_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_certifications_issuer_id" ON "trainer_certifications" USING btree ("issuer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educations_trainer_id" ON "trainer_educations" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educations_degree_type_id" ON "trainer_educations" USING btree ("degree_type_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educations_field_of_study_id" ON "trainer_educations" USING btree ("field_of_study_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educations_specialization_id" ON "trainer_educations" USING btree ("specialization_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educations_institution_id" ON "trainer_educations" USING btree ("institution_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_experience_proofs_trainer_id" ON "trainer_experience_proofs" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_experience_proofs_verified_by_user_id" ON "trainer_experience_proofs" USING btree ("verified_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_references_trainer_id" ON "trainer_references" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_trainings_delivered_trainer_id" ON "trainer_trainings_delivered" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_trainings_delivered_institution_id" ON "trainer_trainings_delivered" USING btree ("institution_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_trainings_delivered_company_id" ON "trainer_trainings_delivered" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_trainings_delivered_mode_id" ON "trainer_trainings_delivered" USING btree ("mode_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_trainings_delivered_urls_training_delivery_id" ON "trainer_trainings_delivered_urls" USING btree ("training_delivery_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_experiences_trainer_id" ON "trainer_work_experiences" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_experiences_company_id" ON "trainer_work_experiences" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_experiences_designation_id" ON "trainer_work_experiences" USING btree ("designation_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_experiences_employment_type_id" ON "trainer_work_experiences" USING btree ("employment_type_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_experiences_city_id" ON "trainer_work_experiences" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_achievement_skills_trainer_achievement_id" ON "trainer_achievement_skills" USING btree ("trainer_achievement_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_achievement_skills_trainer_skill_id" ON "trainer_achievement_skills" USING btree ("trainer_skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_certification_skills_certification_id" ON "trainer_certification_skills" USING btree ("certification_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_certification_skills_trainer_skill_id" ON "trainer_certification_skills" USING btree ("trainer_skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educational_skills_education_id" ON "trainer_educational_skills" USING btree ("education_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educational_skills_trainer_skill_id" ON "trainer_educational_skills" USING btree ("trainer_skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_skills_trainer_id" ON "trainer_skills" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_skills_skill_id" ON "trainer_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_training_topics_trainer_id" ON "trainer_training_topics" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_training_topics_trainer_skill_id" ON "trainer_training_topics" USING btree ("trainer_skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_skills_work_experience_id" ON "trainer_work_skills" USING btree ("work_experience_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_skills_trainer_skill_id" ON "trainer_work_skills" USING btree ("trainer_skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_audiences_trainer_id" ON "trainer_audiences" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_contact_details_trainer_id" ON "trainer_contact_details" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_demo_materials_trainer_id" ON "trainer_demo_materials" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_demo_materials_material_type_id" ON "trainer_demo_materials" USING btree ("material_type_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_languages_instruction_trainer_id" ON "trainer_languages_instruction" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_languages_instruction_language_id" ON "trainer_languages_instruction" USING btree ("language_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_languages_spoken_trainer_id" ON "trainer_languages_spoken" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_languages_spoken_language_id" ON "trainer_languages_spoken" USING btree ("language_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_profile_links_trainer_id" ON "trainer_profile_links" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_profile_links_profile_link_type_id" ON "trainer_profile_links" USING btree ("profile_link_type_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_resume_links_trainer_id" ON "trainer_resume_links" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_availability_slots_trainer_id_start_time" ON "trainer_availability_slots" USING btree ("trainer_id","start_time");--> statement-breakpoint
CREATE INDEX "idx_trainer_availability_slots_city_id" ON "trainer_availability_slots" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_availability_slots_mode_id" ON "trainer_availability_slots" USING btree ("mode_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_account_logs_trainer_id" ON "trainer_account_logs" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_admin_creation_logs_trainer_id" ON "trainer_admin_creation_logs" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_admin_creation_logs_admin_id" ON "trainer_admin_creation_logs" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_verification_logs_trainer_id" ON "trainer_verification_logs" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_verification_logs_verified_by_user_id" ON "trainer_verification_logs" USING btree ("verified_by_user_id");
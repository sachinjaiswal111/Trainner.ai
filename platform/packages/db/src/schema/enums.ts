import { pgEnum } from "drizzle-orm/pg-core";
import {
  ACCOUNT_STATUS,
  APPLICATION_STATUS,
  CONTACT_TYPE,
  GENDER,
  LANGUAGE_PROFICIENCY,
  ONBOARDING_PATH,
  ONBOARDING_STATUS,
  OTP_PURPOSE,
  ROLE_CATEGORY,
  enumValues,
} from "@trainerr/enums";

// Native Postgres enums for every enum(...) in schema.js. Values come from
// @trainerr/enums so the DB, the API's Zod schemas and the frontend share one
// source of truth. Adding a value = edit @trainerr/enums + db:generate.
export const accountStatusEnum = pgEnum("account_status", enumValues(ACCOUNT_STATUS));
export const genderEnum = pgEnum("gender", enumValues(GENDER));
export const onboardingPathEnum = pgEnum("onboarding_path", enumValues(ONBOARDING_PATH));
export const onboardingStatusEnum = pgEnum("onboarding_status", enumValues(ONBOARDING_STATUS));
export const applicationStatusEnum = pgEnum("application_status", enumValues(APPLICATION_STATUS));
export const languageProficiencyEnum = pgEnum("language_proficiency", enumValues(LANGUAGE_PROFICIENCY));
export const roleCategoryEnum = pgEnum("role_category", enumValues(ROLE_CATEGORY));
export const contactTypeEnum = pgEnum("contact_type", enumValues(CONTACT_TYPE));
// Auth addition (not in schema.js).
export const otpPurposeEnum = pgEnum("otp_purpose", enumValues(OTP_PURPOSE));

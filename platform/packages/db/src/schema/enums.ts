import { pgEnum } from "drizzle-orm/pg-core";
import {
  ACCOUNT_STATUS,
  APPLICATION_STATUS,
  AUDIENCE_TYPE,
  CONTACT_TYPE,
  GENDER,
  ONBOARDING_PATH,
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
export const applicationStatusEnum = pgEnum("application_status", enumValues(APPLICATION_STATUS));
// Whom the trainer teaches (trainer_audiences.audience_type). Addition beyond schema.js (text there).
export const audienceTypeEnum = pgEnum("audience_type", enumValues(AUDIENCE_TYPE));
export const roleCategoryEnum = pgEnum("role_category", enumValues(ROLE_CATEGORY));
export const contactTypeEnum = pgEnum("contact_type", enumValues(CONTACT_TYPE));
// Auth addition (not in schema.js).
export const otpPurposeEnum = pgEnum("otp_purpose", enumValues(OTP_PURPOSE));

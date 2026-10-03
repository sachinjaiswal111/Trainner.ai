// Pattern: `as const` object + derived union type, one block per vocabulary.
// Values mirror the enum(...) definitions in schema.js (the schema source of
// truth). db builds its pgEnums from these, types builds its Zod enums from
// these - never redeclare the string literals anywhere else.

type ValuesOf<T> = T[keyof T];

// Helper for pgEnum / z.enum, which both need a non-empty string tuple.
export function enumValues<T extends Record<string, string>>(obj: T): [ValuesOf<T>, ...ValuesOf<T>[]] {
  return Object.values(obj) as [ValuesOf<T>, ...ValuesOf<T>[]];
}

export const ACCOUNT_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
  DEACTIVATED: "deactivated",
} as const;
export type AccountStatus = ValuesOf<typeof ACCOUNT_STATUS>;

export const GENDER = {
  MALE: "male",
  FEMALE: "female",
  OTHER: "other",
  PREFER_NOT: "prefer_not",
} as const;
export type Gender = ValuesOf<typeof GENDER>;

export const ONBOARDING_PATH = {
  SALES_LED: "sales_led",
  SELF_SERVE: "self_serve",
} as const;
export type OnboardingPath = ValuesOf<typeof ONBOARDING_PATH>;

export const ONBOARDING_STATUS = {
  NOT_STARTED: "not_started",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
} as const;
export type OnboardingStatus = ValuesOf<typeof ONBOARDING_STATUS>;

export const APPLICATION_STATUS = {
  NOT_REQUIRED: "not_required",
  SUBMITTED: "submitted",
  IN_REVIEW: "in_review",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;
export type ApplicationStatus = ValuesOf<typeof APPLICATION_STATUS>;

export const LANGUAGE_PROFICIENCY = {
  LOW: "low",
  BASIC: "basic",
  PROFICIENT: "proficient",
} as const;
export type LanguageProficiency = ValuesOf<typeof LANGUAGE_PROFICIENCY>;

export const ROLE_CATEGORY = {
  INDUSTRY: "industry",
  TRAINING: "training",
  ACADEMIC: "academic",
  OTHER: "other",
} as const;
export type RoleCategory = ValuesOf<typeof ROLE_CATEGORY>;

export const CONTACT_TYPE = {
  EMAIL: "email",
  PHONE: "phone",
} as const;
export type ContactType = ValuesOf<typeof CONTACT_TYPE>;

// trainer_audiences.audience_level is plain `text` in schema.js; typed via .$type<>().
export const AUDIENCE_LEVEL = {
  K12: "K-12",
  UG: "UG",
  PG: "PG",
  WORKING_PROFESSIONALS: "Working professionals",
} as const;
export type AudienceLevel = ValuesOf<typeof AUDIENCE_LEVEL>;

// strict_enum_delivery_modes.name seed values.
export const DELIVERY_MODE = {
  ONLINE: "online",
  OFFLINE: "offline",
} as const;
export type DeliveryMode = ValuesOf<typeof DELIVERY_MODE>;

// auth_otps.purpose (auth-only addition, not in schema.js). Each purpose is
// its own flow: an OTP issued for one is never accepted by the other.
export const OTP_PURPOSE = {
  // Admin console sign-in: code emailed to admins.email (/auth endpoints only).
  ADMIN_LOGIN: "admin_login",
  // Trainer onboarding step 1: proves possession of a WhatsApp number.
  // Independent of admin auth - never accepted by /auth endpoints.
  TRAINER_AUTH: "trainer_auth",
} as const;
export type OtpPurpose = ValuesOf<typeof OTP_PURPOSE>;

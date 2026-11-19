import { boolean, foreignKey, index, integer, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { users } from "./users";

// Lookup tables from schema.js.
//  - enum_*        : user-extendable; new rows start is_admin_approved = false.
//  - strict_enum_* : admin-curated, fixed vocabulary (no approval flag).

export const ENUM_LANGUAGES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_languages_name", message: "A language with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_languages_normalized_name", message: "A language with this name already exists" },
} as const;

// Teaching languages (step 4): seeded base list + trainer-added PENDING rows, like enum_cities.
// normalized_name + created_by_user_id are additions beyond schema.js (migration 0018).
export const enumLanguages = pgTable(
  "enum_languages",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_LANGUAGES_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_LANGUAGES_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_languages_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_languages_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_TRAINING_KINDS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_training_kinds_name", message: "A training kind with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_training_kinds_normalized_name", message: "A training kind with this name already exists" },
} as const;

// Kinds of training the trainer runs (step 4): trainer-added names start PENDING, like enum_skills.
// Additions beyond schema.js (migration 0018).
export const enumTrainingKinds = pgTable(
  "enum_training_kinds",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_TRAINING_KINDS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_TRAINING_KINDS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_training_kinds_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_training_kinds_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_STREAMS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_streams_name", message: "A stream with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_streams_normalized_name", message: "A stream with this name already exists" },
} as const;

// Streams the trainer teaches (step 4): trainer-added names start PENDING, like enum_cities.
// Additions beyond schema.js (migration 0018).
export const enumStreams = pgTable(
  "enum_streams",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_STREAMS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_STREAMS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_streams_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_streams_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_COMPANIES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_companies_name", message: "A company with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_companies_normalized_name", message: "A company with this name already exists" },
} as const;

// Companies and designations are typed as FREE TEXT by trainers (work experience): an
// existing row is found by normalized_name (trimmed, lowercased, single-spaced), else a
// PENDING one is added (is_admin_approved false, created_by_user_id) for an admin to review.
// normalized_name + created_by_user_id are additions beyond schema.js (migration 0010).
export const enumCompanies = pgTable(
  "enum_companies",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    logoUrl: text("logo_url"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_COMPANIES_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_COMPANIES_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_companies_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_companies_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_DESIGNATIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_designations_name", message: "A designation with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_designations_normalized_name", message: "A designation with this name already exists" },
} as const;

export const enumDesignations = pgTable(
  "enum_designations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_DESIGNATIONS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_DESIGNATIONS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_designations_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_designations_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_SKILLS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_skills_name", message: "A skill with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_skills_normalized_name", message: "A skill with this name already exists" },
} as const;

// Typed / picked by trainers on work + training entries - find-or-add PENDING like
// enum_companies. normalized_name + created_by_user_id are additions beyond schema.js (migration 0017).
export const enumSkills = pgTable(
  "enum_skills",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_SKILLS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_SKILLS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_skills_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_skills_created_by_user_id").on(t.createdByUserId),
  ],
);

export const STRICT_ENUM_SECTORS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_strict_enum_sectors_name", message: "A sector with this name already exists" },
} as const;

export const strictEnumSectors = pgTable(
  "strict_enum_sectors",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [unique(STRICT_ENUM_SECTORS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const STRICT_ENUM_EMPLOYMENT_TYPES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_strict_enum_employment_types_name", message: "An employment type with this name already exists" },
} as const;

export const strictEnumEmploymentTypes = pgTable(
  "strict_enum_employment_types",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [unique(STRICT_ENUM_EMPLOYMENT_TYPES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_DEGREE_TYPES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_degree_types_name", message: "A degree type with this name already exists" },
} as const;

export const enumDegreeTypes = pgTable(
  "enum_degree_types",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_DEGREE_TYPES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_FIELDS_OF_STUDY_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_fields_of_study_name", message: "A field of study with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_fields_of_study_normalized_name", message: "A field of study with this name already exists" },
} as const;

// Fields of study + specializations are typed as FREE TEXT by trainers (education) -
// find-or-add PENDING like enum_companies. normalized_name + created_by_user_id are
// additions beyond schema.js (migration 0013).
export const enumFieldsOfStudy = pgTable(
  "enum_fields_of_study",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_FIELDS_OF_STUDY_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_FIELDS_OF_STUDY_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_fields_of_study_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_fields_of_study_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_SPECIALIZATIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_specializations_name", message: "A specialization with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_specializations_normalized_name", message: "A specialization with this name already exists" },
} as const;

export const enumSpecializations = pgTable(
  "enum_specializations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_SPECIALIZATIONS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_SPECIALIZATIONS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_specializations_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_specializations_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_INSTITUTIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_institutions_name", message: "An institution with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_institutions_normalized_name", message: "An institution with this name already exists" },
} as const;

// Typed as FREE TEXT by trainers (training experience) - find-or-add PENDING like
// enum_companies. normalized_name + created_by_user_id are additions beyond schema.js (migration 0012).
export const enumInstitutions = pgTable(
  "enum_institutions",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    logoUrl: text("logo_url"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_INSTITUTIONS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_INSTITUTIONS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_institutions_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_institutions_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_CERTIFICATIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_certifications_name", message: "A certification with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_certifications_normalized_name", message: "A certification with this name already exists" },
} as const;

// Certifications + issuers are typed as FREE TEXT by trainers - find-or-add PENDING like
// enum_companies. normalized_name + created_by_user_id are additions beyond schema.js (migration 0015).
export const enumCertifications = pgTable(
  "enum_certifications",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_CERTIFICATIONS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_CERTIFICATIONS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_certifications_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_certifications_created_by_user_id").on(t.createdByUserId),
  ],
);

export const ENUM_ISSUERS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_issuers_name", message: "An issuer with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_issuers_normalized_name", message: "An issuer with this name already exists" },
} as const;

export const enumIssuers = pgTable(
  "enum_issuers",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    logoUrl: text("logo_url"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    unique(ENUM_ISSUERS_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_ISSUERS_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    foreignKey({ name: "fk_enum_issuers_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    index("idx_enum_issuers_created_by_user_id").on(t.createdByUserId),
  ],
);

export const STRICT_ENUM_DELIVERY_MODES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_strict_enum_delivery_modes_name", message: "A delivery mode with this name already exists" },
} as const;

export const strictEnumDeliveryModes = pgTable(
  "strict_enum_delivery_modes",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [unique(STRICT_ENUM_DELIVERY_MODES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const STRICT_ENUM_URL_MATERIAL_TYPE_CONSTRAINTS = {
  UQ_NAME: { key: "uq_strict_enum_url_material_type_name", message: "A material type with this name already exists" },
} as const;

export const strictEnumUrlMaterialType = pgTable(
  "strict_enum_url_material_type",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [unique(STRICT_ENUM_URL_MATERIAL_TYPE_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_PROFILE_LINK_TYPE_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_profile_link_type_name", message: "A profile link type with this name already exists" },
} as const;

export const enumProfileLinkType = pgTable(
  "enum_profile_link_type",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_PROFILE_LINK_TYPE_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

// Company <-> sector mapping (a company can belong to several sectors).
export const enumCompanySectors = pgTable(
  "enum_company_sectors",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id").notNull(),
    sectorId: integer("sector_id").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_enum_company_sectors_company_id", columns: [t.companyId], foreignColumns: [enumCompanies.id] }),
    foreignKey({ name: "fk_enum_company_sectors_sector_id", columns: [t.sectorId], foreignColumns: [strictEnumSectors.id] }),
    index("idx_enum_company_sectors_company_id").on(t.companyId),
    index("idx_enum_company_sectors_sector_id").on(t.sectorId),
  ],
);

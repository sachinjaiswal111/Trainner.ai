import { boolean, foreignKey, index, integer, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";

// Lookup tables from schema.js.
//  - enum_*        : user-extendable; new rows start is_admin_approved = false.
//  - strict_enum_* : admin-curated, fixed vocabulary (no approval flag).

export const ENUM_LANGUAGES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_languages_name", message: "A language with this name already exists" },
} as const;

export const enumLanguages = pgTable(
  "enum_languages",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_LANGUAGES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_COMPANIES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_companies_name", message: "A company with this name already exists" },
} as const;

export const enumCompanies = pgTable(
  "enum_companies",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    logoUrl: text("logo_url"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_COMPANIES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_DESIGNATIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_designations_name", message: "A designation with this name already exists" },
} as const;

export const enumDesignations = pgTable(
  "enum_designations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_DESIGNATIONS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_SKILLS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_skills_name", message: "A skill with this name already exists" },
} as const;

export const enumSkills = pgTable(
  "enum_skills",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_SKILLS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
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
} as const;

export const enumFieldsOfStudy = pgTable(
  "enum_fields_of_study",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_FIELDS_OF_STUDY_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_SPECIALIZATIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_specializations_name", message: "A specialization with this name already exists" },
} as const;

export const enumSpecializations = pgTable(
  "enum_specializations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_SPECIALIZATIONS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_INSTITUTIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_institutions_name", message: "An institution with this name already exists" },
} as const;

export const enumInstitutions = pgTable(
  "enum_institutions",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    logoUrl: text("logo_url"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_INSTITUTIONS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_CERTIFICATIONS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_certifications_name", message: "A certification with this name already exists" },
} as const;

export const enumCertifications = pgTable(
  "enum_certifications",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_CERTIFICATIONS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ENUM_ISSUERS_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_issuers_name", message: "An issuer with this name already exists" },
} as const;

export const enumIssuers = pgTable(
  "enum_issuers",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    logoUrl: text("logo_url"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [unique(ENUM_ISSUERS_CONSTRAINTS.UQ_NAME.key).on(t.name)],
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

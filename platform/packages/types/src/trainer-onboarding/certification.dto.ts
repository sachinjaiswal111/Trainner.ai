import { z } from "zod";
import { pgIntSchema } from "../common/pg-int.schema";
import { currentYear } from "./education.dto";
import { emptyToNull, formBoolean, type ProofFile } from "./profile-details.shared";

// Onboarding step 3 (Profile details) - "Certifications" section (optional): a LIST of any
// certificates (trainer_certifications), each saved on its own under
// /trainer-onboarding/profile-details/certifications. Certification + issuer are pick-or-add
// names (enum_certifications / enum_issuers). Proof = a certificate FILE and/or a verification
// LINK - at least one is required (user decision; DB check chk_trainer_certifications_proof).

export const CERTIFICATION_NAME_MAX_LENGTH = 150;
export const CERTIFICATION_CREDENTIAL_ID_MAX_LENGTH = 100;
export const CERTIFICATION_URL_MAX_LENGTH = 500;
export const CERTIFICATION_MAX_ENTRIES = 20;
export const CERTIFICATION_MIN_YEAR = 1950;
// An expiry may be at most this many years after the issue year.
export const CERTIFICATION_MAX_VALID_YEARS = 50;

const YEAR_REGEX = /^\d{4}$/;
// Missing or "" -> null.
const nullable = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === undefined ? null : emptyToNull(v)), schema.nullable());

// An https link (e.g. the issuer's verification page).
export const httpsUrlSchema = z
  .string()
  .trim()
  .max(CERTIFICATION_URL_MAX_LENGTH, "Link is too long")
  .url("Enter a valid link (https://…)")
  .refine((v) => v.toLowerCase().startsWith("https://"), "The link must start with https://");

// The plain field object (no cross-field rules) - the FE form reuses its `.shape`.
export const certificationFieldsSchema = z.object({
  certification: z
    .string()
    .trim()
    .min(2, "Enter the certification")
    .max(CERTIFICATION_NAME_MAX_LENGTH, "Name is too long"),
  issuer: z.string().trim().min(2, "Enter who issued it").max(CERTIFICATION_NAME_MAX_LENGTH, "Name is too long"),
  issueYear: z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().regex(YEAR_REGEX, "Enter the year issued (YYYY)")),
  expiryYear: nullable(z.string().trim().regex(YEAR_REGEX, "Enter the expiry year (YYYY)")),
  credentialId: nullable(z.string().trim().max(CERTIFICATION_CREDENTIAL_ID_MAX_LENGTH, "Credential ID is too long")),
  url: nullable(httpsUrlSchema),
  // Edit only: "true" = delete the saved certificate file (no new file sent).
  removeFile: formBoolean.default(false),
});

// Year rules, shared by the API DTO and the FE form.
export function refineCertificationYears(v: { issueYear: string; expiryYear: string | null }, ctx: z.RefinementCtx): void {
  if (!YEAR_REGEX.test(v.issueYear)) return;
  const issue = Number(v.issueYear);
  if (issue < CERTIFICATION_MIN_YEAR) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["issueYear"], message: `Enter a year after ${CERTIFICATION_MIN_YEAR}` });
  } else if (issue > currentYear()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["issueYear"], message: "The issue year can't be in the future" });
  }
  if (v.expiryYear !== null && YEAR_REGEX.test(v.expiryYear)) {
    const expiry = Number(v.expiryYear);
    if (expiry < issue) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["expiryYear"], message: "It can't expire before it was issued" });
    else if (expiry > issue + CERTIFICATION_MAX_VALID_YEARS) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["expiryYear"], message: "That's too far ahead" });
  }
}

// POST /certifications and PUT /certifications/:id - MULTIPART text fields (+ an optional
// `proof` file). "File or link" is checked by the service (it knows the saved file on edit).
export const saveCertificationDto = certificationFieldsSchema.superRefine(refineCertificationYears);
export type SaveCertificationDto = z.infer<typeof saveCertificationDto>;

export const certificationIdParamDto = z.object({ id: pgIntSchema });
export type CertificationIdParamDto = z.infer<typeof certificationIdParamDto>;

// One saved entry (GET list items, POST/PUT answer). Newest issue first.
export interface Certification {
  id: number;
  certification: string;
  issuer: string;
  issueYear: string;
  expiryYear: string | null;
  credentialId: string | null;
  url: string | null;
  file: ProofFile | null;
}

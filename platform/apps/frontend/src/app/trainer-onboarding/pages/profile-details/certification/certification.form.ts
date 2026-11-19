import { z } from "zod";
import {
  CERTIFICATION_CREDENTIAL_ID_MAX_LENGTH,
  certificationFieldsSchema,
  httpsUrlSchema,
  refineCertificationYears,
  type Certification,
  type SaveCertificationDto,
} from "@trainerr/types";
import { proofFileError } from "../profile-details.form";

const YEAR = /^\d{4}$/;
const optionalText = (v: string) => (v.trim() === "" ? null : v.trim());

// Add/edit form. Optional fields are "" while empty. file = a NEW file; removeFile = drop the
// saved one. A file (new or kept) OR a link is required - same rule as the API.
export const certificationFormSchema = (savedFile: boolean) =>
  z
    .object({
      certification: certificationFieldsSchema.shape.certification,
      issuer: certificationFieldsSchema.shape.issuer,
      issueYear: z.string().trim().regex(YEAR, "Enter the year issued (YYYY)"),
      expiryYear: z.string(),
      credentialId: z.string().trim().max(CERTIFICATION_CREDENTIAL_ID_MAX_LENGTH, "Credential ID is too long"),
      url: z.string(),
      file: z.custom<File | null>(),
      removeFile: z.boolean(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
      const url = optionalText(v.url);
      if (url) {
        const parsed = httpsUrlSchema.safeParse(url);
        if (!parsed.success) issue("url", parsed.error.issues[0]!.message);
      }
      if (v.file) {
        const error = proofFileError(v.file);
        if (error) issue("file", error);
      }
      const hasFile = !!v.file || (savedFile && !v.removeFile);
      if (!hasFile && !url) issue("url", "Add the certificate file or its verification link");

      const expiry = v.expiryYear.trim();
      if (expiry !== "" && !YEAR.test(expiry)) return issue("expiryYear", "Enter the expiry year (YYYY)");
      if (YEAR.test(v.issueYear.trim())) refineCertificationYears({ issueYear: v.issueYear.trim(), expiryYear: expiry || null }, ctx);
    });
export type CertificationFormValues = z.infer<ReturnType<typeof certificationFormSchema>>;

export function certificationFormValues(item?: Certification): CertificationFormValues {
  return {
    certification: item?.certification ?? "",
    issuer: item?.issuer ?? "",
    issueYear: item?.issueYear ?? "",
    expiryYear: item?.expiryYear ?? "",
    credentialId: item?.credentialId ?? "",
    url: item?.url ?? "",
    file: null,
    removeFile: false,
  };
}

// Only called with validated values.
export function toSaveCertificationDto(v: CertificationFormValues): SaveCertificationDto {
  return {
    certification: v.certification,
    issuer: v.issuer,
    issueYear: v.issueYear.trim(),
    expiryYear: optionalText(v.expiryYear),
    credentialId: optionalText(v.credentialId),
    url: optionalText(v.url),
    removeFile: v.removeFile,
  };
}

// "Issued 2022 · Expires 2025" / "Issued 2022 · No expiry".
export function formatCertificationYears(c: Pick<Certification, "issueYear" | "expiryYear">): string {
  return `Issued ${c.issueYear} · ${c.expiryYear ? `Expires ${c.expiryYear}` : "No expiry"}`;
}

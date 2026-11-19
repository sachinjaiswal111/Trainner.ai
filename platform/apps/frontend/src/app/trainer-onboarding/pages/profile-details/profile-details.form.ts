import { z } from "zod";
import { MONTH_REGEX, PROOF_FILE_EXTENSIONS, PROOF_MAX_MB, SKILLS_PER_ENTRY_MAX, refinePeriod } from "@trainerr/types";

// Form helpers shared by the profile-details list sections (work + training experience).

// A select that must be chosen. Boolean(v), not `v !== null`: TS would infer a type guard
// and drop null from the form type.
export const required = <T>(message: string) => z.custom<T | null>().refine((v) => Boolean(v), message);

// Skills on a work / training entry: 1..SKILLS_PER_ENTRY_MAX names (the API's rule).
export const skillsFormField = () =>
  z.array(z.string()).min(1, "Add at least one skill").max(SKILLS_PER_ENTRY_MAX, `Add up to ${SKILLS_PER_ENTRY_MAX} skills`);

// The same checks the API makes on the name + size (it also checks the CONTENT).
export function proofFileError(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!PROOF_FILE_EXTENSIONS.some((ext) => name.endsWith(ext))) return "Please upload a JPG, PNG, PDF, DOC or DOCX file.";
  if (file.size > PROOF_MAX_MB * 1024 * 1024) return `That file is larger than ${PROOF_MAX_MB} MB.`;
  return null;
}

// Proof rule for an add/edit form: a chosen file must pass proofFileError; with none, the
// entry must already have a saved proof (editing).
export function refineProof(proof: File | null, hasSavedProof: boolean, missingMessage: string, ctx: z.RefinementCtx): void {
  if (proof) {
    const error = proofFileError(proof);
    if (error) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["proof"], message: error });
  } else if (!hasSavedProof) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["proof"], message: missingMessage });
  }
}

// Period rule for a form whose endMonth is "" while empty / ongoing: the API's refinePeriod.
export function refineFormPeriod(v: { startMonth: string; endMonth: string; isOngoing: boolean }, ctx: z.RefinementCtx): void {
  if (!MONTH_REGEX.test(v.startMonth)) return; // the field itself already reports it
  if (!v.isOngoing && v.endMonth !== "" && !MONTH_REGEX.test(v.endMonth)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endMonth"], message: "Choose the month you ended" });
    return;
  }
  refinePeriod({ startMonth: v.startMonth, endMonth: v.isOngoing || v.endMonth === "" ? null : v.endMonth, isOngoing: v.isOngoing }, ctx);
}

// "2026-11" -> "Nov 2026".
export function formatMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(year!, m! - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

// "Jan 2023 – Present" / "Jan 2023 – Jun 2023".
export function formatPeriod(v: { startMonth: string; endMonth: string | null; isOngoing: boolean }): string {
  return `${formatMonth(v.startMonth)} – ${v.isOngoing || !v.endMonth ? "Present" : formatMonth(v.endMonth)}`;
}

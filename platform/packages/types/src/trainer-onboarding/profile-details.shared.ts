import { z } from "zod";

// Building blocks shared by the step 3 (Profile details) list sections - work experience,
// training experience: proof files, free-text lookups, month periods, multipart fields.

// Proof file (one per entry): required on create, optional on edit (no file = keep the
// stored one). The backend checks the CONTENT (magic bytes) matches the extension.
export const PROOF_MAX_MB = 5;
export const PROOF_FILE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx"] as const;

// The stored proof: its (sanitized) file name + a short-lived signed link that DOWNLOADS it.
export interface ProofFile {
  name: string;
  type: string; // MIME
  downloadUrl: string;
  downloadUrlExpiresInSeconds: number;
}

// Trimmed + single-spaced + lowercased: normalized_name of enum_companies / enum_designations /
// enum_institutions (free text -> find-or-add PENDING).
export const normalizeLookupName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

// A month as "YYYY-MM" (what <input type="month"> gives). Stored as the 1st of that month.
export const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
export const monthSchema = (label: string) => z.string().trim().regex(MONTH_REGEX, `Choose the month you ${label}`);

// The current month as "YYYY-MM" in INDIA time (user decision): the server usually runs in
// UTC, which would call the current Indian month "future" just after midnight on the 1st.
const indiaMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" });
export function currentMonth(now = new Date()): string {
  const parts = indiaMonth.formatToParts(now);
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

// Multipart sends every field as a string: "true"/"false" -> boolean, "" -> null.
export const formBoolean = z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean());
export const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

// Skills on a work / training entry (user decision): 1..20 names, picked from the skills search or
// typed (the API reuses the same-normalized-name enum_skills row or adds a PENDING one).
export const SKILLS_PER_ENTRY_MAX = 20;
export const SKILL_NAME_MAX_LENGTH = 60;

// An enum_skills row.
export interface SkillOption {
  id: number;
  name: string;
}

// Multipart sends the list as ONE JSON string field (`skills='["React","Node.js"]'`); a JSON
// body may send the array itself. Names are trimmed + single-spaced; duplicates (same normalized
// name) are dropped, keeping the first spelling.
export const skillsFieldSchema = z
  .preprocess(
    (v) => {
      if (typeof v !== "string") return v;
      try {
        return JSON.parse(v);
      } catch {
        return v;
      }
    },
    z
      .array(
        z
          .string()
          .trim()
          .min(1, "A skill can't be empty")
          .max(SKILL_NAME_MAX_LENGTH, `Keep each skill under ${SKILL_NAME_MAX_LENGTH} characters`),
        { required_error: "Add at least one skill", invalid_type_error: "Add at least one skill" },
      )
      .min(1, "Add at least one skill")
      .max(SKILLS_PER_ENTRY_MAX, `Add up to ${SKILLS_PER_ENTRY_MAX} skills`),
  )
  .transform((names) => {
    const seen = new Set<string>();
    return names
      .map((n) => n.replace(/\s+/g, " "))
      .filter((n) => {
        const key = normalizeLookupName(n);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  });

// Period rules, shared by the API DTOs and the FE forms: nothing in the future; an end
// only when not ongoing, and not before the start. "YYYY-MM" strings compare correctly.
export function refinePeriod(v: { startMonth: string; endMonth: string | null; isOngoing: boolean }, ctx: z.RefinementCtx): void {
  const now = currentMonth();
  if (v.startMonth > now) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["startMonth"], message: "The start can't be in the future" });
  if (v.isOngoing) {
    if (v.endMonth !== null) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endMonth"], message: "Leave the end empty while you still do this" });
  } else if (v.endMonth === null) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endMonth"], message: "Choose the month you ended" });
  } else if (v.endMonth < v.startMonth) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endMonth"], message: "The end can't be before the start" });
  } else if (v.endMonth > now) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endMonth"], message: "The end can't be in the future" });
  }
}

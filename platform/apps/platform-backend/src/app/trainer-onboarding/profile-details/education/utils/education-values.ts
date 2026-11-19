import { lookupsRepository, type DbClient, type EducationRecord, type EducationValues } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, normalizeLookupName, type Education, type SaveEducationDto } from "@trainerr/types";
import { toProofFile } from "../../utils/proof-file";

const collapseSpaces = (s: string) => s.trim().replace(/\s+/g, " ");
const pending = (name: string, userId: number) => {
  const clean = collapseSpaces(name);
  return { name: clean, normalizedName: normalizeLookupName(clean), createdByUserId: userId };
};

// Read-only check BEFORE anything is uploaded or written: the degree type exists and is
// approved (the DTO already checked shapes, years and the grade).
export async function assertEducationRefs(fields: SaveEducationDto): Promise<void> {
  if (!(await lookupsRepository.findDegreeTypeById(fields.degreeTypeId))) {
    throw new BadRequestError("Choose a valid degree", API_ERROR_CODE.VALIDATION_FAILED);
  }
}

// Inside the save transaction: free-text field of study / specialization / institution ->
// the existing row with the same normalized name, or a new PENDING one; years -> Jan 1st.
export async function buildEducationValues(
  fields: SaveEducationDto,
  userId: number,
  certificateKey: string,
  tx: DbClient,
): Promise<EducationValues> {
  const field = await lookupsRepository.findOrCreateFieldOfStudy(pending(fields.fieldOfStudy, userId), tx);
  const specialization = fields.specialization
    ? await lookupsRepository.findOrCreateSpecialization(pending(fields.specialization, userId), tx)
    : null;
  const institution = await lookupsRepository.findOrCreateInstitution(pending(fields.institution, userId), tx);
  return {
    degreeTypeId: fields.degreeTypeId,
    fieldOfStudyId: field.id,
    specializationId: specialization?.id ?? null,
    institutionId: institution.id,
    startDate: `${fields.startYear}-01-01`,
    endDate: fields.endYear ? `${fields.endYear}-01-01` : null,
    isOngoing: fields.isOngoing,
    gradeType: fields.gradeType,
    percentage: fields.grade === null ? null : String(fields.grade),
    certificateUrl: certificateKey,
  };
}

// DB record -> API entity (dates -> years, numeric -> number, certificate -> name + download link).
export async function toEducation(r: EducationRecord, isHighest: boolean): Promise<Education> {
  return {
    id: r.id,
    degreeType: r.degreeType,
    fieldOfStudy: r.fieldOfStudy,
    specialization: r.specialization,
    institution: r.institution,
    startYear: r.startDate.slice(0, 4),
    endYear: r.endDate ? r.endDate.slice(0, 4) : null,
    isOngoing: r.isOngoing,
    gradeType: r.gradeType,
    grade: r.grade === null ? null : Number(r.grade),
    isHighest,
    proof: await toProofFile(r.certificateKey),
  };
}

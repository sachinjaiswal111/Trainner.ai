import { lookupsRepository, type DbClient, type WorkExperienceRecord, type WorkExperienceValues } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, normalizeLookupName, type SaveWorkExperienceDto, type WorkExperience } from "@trainerr/types";
import { assertCityChoice, resolveCityId } from "../../utils/city";
import { toProofFile } from "../../utils/proof-file";

const collapseSpaces = (s: string) => s.trim().replace(/\s+/g, " ");

// Read-only checks BEFORE anything is uploaded or written: the employment type exists and
// the city choice is usable (the DTO already checked shapes, lengths and the period).
export async function assertWorkExperienceRefs(fields: SaveWorkExperienceDto, userId: number): Promise<void> {
  if (!(await lookupsRepository.findEmploymentTypeById(fields.employmentTypeId))) {
    throw new BadRequestError("Choose a valid employment type", API_ERROR_CODE.VALIDATION_FAILED);
  }
  await assertCityChoice(fields, userId);
}

// Inside the save transaction: free-text title/company -> the existing enum_designations /
// enum_companies row with the same normalized name, or a new PENDING one; the city ->
// picked id or found/added; months -> the 1st of that month.
export async function buildWorkExperienceValues(
  fields: SaveWorkExperienceDto,
  userId: number,
  proofKey: string,
  tx: DbClient,
): Promise<WorkExperienceValues> {
  const title = collapseSpaces(fields.title);
  const company = collapseSpaces(fields.company);
  const designation = await lookupsRepository.findOrCreateDesignation(
    { name: title, normalizedName: normalizeLookupName(title), createdByUserId: userId },
    tx,
  );
  const companyRow = await lookupsRepository.findOrCreateCompany(
    { name: company, normalizedName: normalizeLookupName(company), createdByUserId: userId },
    tx,
  );
  return {
    designationId: designation.id,
    companyId: companyRow.id,
    roleCategory: fields.roleCategory,
    employmentTypeId: fields.employmentTypeId,
    cityId: await resolveCityId(fields, userId, tx),
    startDate: `${fields.startMonth}-01`,
    endDate: fields.isOngoing || !fields.endMonth ? null : `${fields.endMonth}-01`,
    isOngoing: fields.isOngoing,
    description: fields.description,
    proofUrl: proofKey,
  };
}

// DB record -> API entity ("YYYY-MM-DD" -> "YYYY-MM", proof -> name + download link).
export async function toWorkExperience(r: WorkExperienceRecord): Promise<WorkExperience> {
  return {
    id: r.id,
    title: r.title,
    company: r.company,
    roleCategory: r.roleCategory,
    employmentType: r.employmentType,
    startMonth: r.startDate.slice(0, 7),
    endMonth: r.endDate ? r.endDate.slice(0, 7) : null,
    isOngoing: r.isOngoing,
    city: r.city,
    country: r.country,
    description: r.description ?? "",
    skills: r.skills,
    proof: await toProofFile(r.proofKey),
  };
}

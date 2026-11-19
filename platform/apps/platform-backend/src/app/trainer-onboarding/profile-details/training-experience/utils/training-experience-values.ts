import { lookupsRepository, type DbClient, type TrainingExperienceRecord, type TrainingExperienceValues } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, normalizeLookupName, type SaveTrainingExperienceDto, type TrainingExperience } from "@trainerr/types";
import { toProofFile } from "../../utils/proof-file";

const collapseSpaces = (s: string) => s.trim().replace(/\s+/g, " ");

// Read-only check BEFORE anything is uploaded or written: the delivery mode exists (the DTO
// already checked shapes, lengths and the period).
export async function assertTrainingExperienceRefs(fields: SaveTrainingExperienceDto): Promise<void> {
  if (!(await lookupsRepository.findDeliveryModeById(fields.modeId))) {
    throw new BadRequestError("Choose a valid mode (online or offline)", API_ERROR_CODE.VALIDATION_FAILED);
  }
}

// Inside the save transaction: the free-text name -> the existing enum_institutions /
// enum_companies row (by place) with the same normalized name, or a new PENDING one;
// months -> the 1st of that month.
export async function buildTrainingExperienceValues(
  fields: SaveTrainingExperienceDto,
  userId: number,
  tx: DbClient,
): Promise<TrainingExperienceValues> {
  const name = collapseSpaces(fields.organisation);
  const lookup = { name, normalizedName: normalizeLookupName(name), createdByUserId: userId };
  const atInstitute = fields.place === "institute";
  const organisation = atInstitute
    ? await lookupsRepository.findOrCreateInstitution(lookup, tx)
    : await lookupsRepository.findOrCreateCompany(lookup, tx);
  return {
    isDeliveredAtInstitute: atInstitute,
    isDeliveredAtCompany: !atInstitute,
    institutionId: atInstitute ? organisation.id : null,
    companyId: atInstitute ? null : organisation.id,
    title: collapseSpaces(fields.title),
    modeId: fields.modeId,
    startDate: `${fields.startMonth}-01`,
    endDate: fields.isOngoing || !fields.endMonth ? null : `${fields.endMonth}-01`,
    isOngoing: fields.isOngoing,
    numberOfStudents: fields.numberOfStudents,
    description: fields.description,
  };
}

// DB record -> API entity ("YYYY-MM-DD" -> "YYYY-MM", proof -> name + download link).
export async function toTrainingExperience(r: TrainingExperienceRecord): Promise<TrainingExperience> {
  return {
    id: r.id,
    place: r.place,
    organisation: r.organisation,
    title: r.title,
    mode: r.mode,
    startMonth: r.startDate.slice(0, 7),
    endMonth: r.endDate ? r.endDate.slice(0, 7) : null,
    isOngoing: r.isOngoing,
    numberOfStudents: r.numberOfStudents,
    description: r.description,
    skills: r.skills,
    proof: r.proofKey ? await toProofFile(r.proofKey) : null,
  };
}

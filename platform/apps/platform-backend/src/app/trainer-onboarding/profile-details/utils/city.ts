import { locationsRepository, type CityRecord, type DbClient } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, normalizeCityName } from "@trainerr/types";

// The city part of any profile-details DTO (cityChoiceFields in @trainerr/types).
type CityChoice = { cityId?: number; stateId?: number; newCityName?: string };

// Read-only check BEFORE anything is uploaded or written: a picked city must be one the
// trainer may use (approved, or their own pending one); an added city needs a real state.
// The DTO already guarantees exactly one of the two shapes.
export async function assertCityChoice(choice: CityChoice, userId: number): Promise<void> {
  if (choice.cityId !== undefined) {
    if (!(await locationsRepository.findUsableCity(choice.cityId, userId))) {
      throw new BadRequestError("Choose a city from the list", API_ERROR_CODE.VALIDATION_FAILED);
    }
  } else if (!(await locationsRepository.findStateById(choice.stateId!))) {
    throw new BadRequestError("Select a valid state", API_ERROR_CODE.VALIDATION_FAILED);
  }
}

// Inside the save transaction: the picked city, or the added one - an existing city of
// that state with the same normalized name is reused, otherwise a PENDING row is created
// (not approved, no coordinates, created_by_user_id = the trainer) for an admin to verify.
export async function resolveCityId(choice: CityChoice, userId: number, tx: DbClient): Promise<number> {
  if (choice.cityId !== undefined) return choice.cityId;
  const name = choice.newCityName!;
  const city: CityRecord = await locationsRepository.findOrCreateCity(
    { stateId: choice.stateId!, name, normalizedName: normalizeCityName(name), createdByUserId: userId },
    tx,
  );
  return city.id;
}

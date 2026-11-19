import { compensationRepository } from "@trainerr/dal";
import type { Compensation } from "@trainerr/types";

// The trainer's OWN fee (numeric strings -> numbers); nothing saved -> empty.
export async function getCompensation(userId: number): Promise<Compensation> {
  const row = await compensationRepository.findForTrainer(userId);
  return {
    perHour: row?.perHour ? Number(row.perHour) : null,
    perDay: row?.perDay ? Number(row.perDay) : null,
    isNegotiable: row?.isNegotiable ?? false,
  };
}

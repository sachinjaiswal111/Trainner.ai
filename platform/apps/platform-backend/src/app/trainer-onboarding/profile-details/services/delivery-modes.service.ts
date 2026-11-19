import { lookupsRepository } from "@trainerr/dal";
import type { DeliveryModeOption } from "@trainerr/types";

// strict_enum_delivery_modes (seeded by db:seed: online, offline) in seed order.
export async function listDeliveryModes(): Promise<DeliveryModeOption[]> {
  return lookupsRepository.listDeliveryModes();
}

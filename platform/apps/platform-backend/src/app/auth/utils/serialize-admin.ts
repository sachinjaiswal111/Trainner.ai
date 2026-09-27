import type { AdminAuthRecord } from "@trainerr/dal";
import type { AdminMe } from "@trainerr/types";

// Whitelists public fields - passwordHash / tokenVersion never leave the server.
export function serializeAdminMe(admin: AdminAuthRecord): AdminMe {
  return {
    userId: admin.userId,
    adminId: admin.adminId,
    name: admin.name,
    email: admin.email,
    phone: admin.phone ?? "",
    role: admin.role,
  };
}

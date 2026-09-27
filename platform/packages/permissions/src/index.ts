// RBAC vocabulary only. Each admin has exactly ONE role (admins.role_id ->
// admin_roles). These strings are the admin_roles.name seed values - the DB
// row is looked up by name, so never rename a value without a migration.
export const ADMIN_ROLE = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  VERIFIER: "VERIFIER",
} as const;
export type AdminRole = (typeof ADMIN_ROLE)[keyof typeof ADMIN_ROLE];

export const ADMIN_ROLES = Object.values(ADMIN_ROLE) as [AdminRole, ...AdminRole[]];

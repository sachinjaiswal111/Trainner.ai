import { ConflictError } from "./errors";

// The `postgres` driver throws raw Postgres error shapes:
// 23505 = unique_violation, 23503 = foreign_key_violation.
interface PostgresErrorLike { code?: string; constraint_name?: string; cause?: unknown }
interface ConstraintEntry { key: string; message: string }

// Drizzle (>= 0.44) wraps driver errors in DrizzleQueryError and puts the raw
// Postgres error in `.cause` - without unwrapping, no violation ever matches.
function toPgError(err: unknown): PostgresErrorLike | undefined {
  const outer = err as PostgresErrorLike | null;
  if (!outer || typeof outer !== "object") return undefined;
  return outer.code ? outer : (outer.cause as PostgresErrorLike | undefined);
}

export function getUniqueViolationConstraint(err: unknown): string | undefined {
  const pgErr = toPgError(err);
  return pgErr?.code === "23505" ? pgErr.constraint_name : undefined;
}

export function getForeignKeyViolationConstraint(err: unknown): string | undefined {
  const pgErr = toPgError(err);
  return pgErr?.code === "23503" ? pgErr.constraint_name : undefined;
}

// Looks the violated constraint up in a <TABLE>_CONSTRAINTS object (see db)
// and throws ConflictError with its message. Returns normally if it isn't a
// match - the caller then rethrows the original error.
export function assertNoUniqueViolation(err: unknown, constraints: Record<string, ConstraintEntry>): void {
  const name = getUniqueViolationConstraint(err);
  const match = name && Object.values(constraints).find((entry) => entry.key === name);
  if (match) throw new ConflictError(match.message);
}

export function assertNoForeignKeyViolation(err: unknown, constraints: Record<string, ConstraintEntry>): void {
  const name = getForeignKeyViolationConstraint(err);
  const match = name && Object.values(constraints).find((entry) => entry.key === name);
  if (match) throw new ConflictError(match.message);
}

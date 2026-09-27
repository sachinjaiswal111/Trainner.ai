import { z } from "zod";

// Postgres `integer` bounds - use for any id coming from the client so an
// out-of-range value is a 400, not a DB error.
export const pgIntSchema = z.coerce.number().int().min(1).max(2_147_483_647);

import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type DbClient = PostgresJsDatabase<typeof schema>;

export interface DbClientOptions {
  // Defaults to 1 (no real pooling) - safe for per-invocation runtimes
  // (Lambda). Long-running servers opt in to a real pool explicitly.
  max?: number;
  idleTimeoutSeconds?: number;
  connectTimeoutSeconds?: number;
}

export function createDbClient(databaseUrl: string, options: DbClientOptions = {}) {
  const queryClient = postgres(databaseUrl, {
    max: options.max ?? 1,
    idle_timeout: options.idleTimeoutSeconds,
    connect_timeout: options.connectTimeoutSeconds,
    // NON-NEGOTIABLE with a transaction-mode pooler (Supabase 6543 / PgBouncer
    // transaction mode): named prepared statements break across backends.
    // false = unnamed prepared statements: still parameterised, and correct
    // on a direct connection too.
    prepare: false,
  });
  const db = drizzle(queryClient, { schema });
  return { db, close: () => queryClient.end() };
}

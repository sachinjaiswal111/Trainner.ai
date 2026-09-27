import { createDbClient, type DbClient, type DbClientOptions } from "@trainerr/db";

export type { DbClient, DbClientOptions };

let dbClient: DbClient | undefined;
let closeClient: (() => Promise<void>) | undefined;

// Called ONCE at process start (app server.ts). No app creates its own
// connection. Idempotent. Omit options for the safe single-connection default.
export function initDal(databaseUrl: string, options?: DbClientOptions): void {
  if (dbClient) return;
  const { db, close } = createDbClient(databaseUrl, options);
  dbClient = db;
  closeClient = close;
}

export function getDb(): DbClient {
  if (!dbClient) throw new Error("DAL not initialized - call initDal(databaseUrl) first");
  return dbClient;
}

// For writes spanning several repository calls that must succeed/fail together.
// `tx` is assignable to DbClient, so pass it into any repo fn's optional `db` param.
export async function withTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  return getDb().transaction(fn);
}

export async function closeDal(): Promise<void> {
  await closeClient?.();
  dbClient = undefined;
  closeClient = undefined;
}

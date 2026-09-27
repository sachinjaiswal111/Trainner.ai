import { AsyncLocalStorage } from "node:async_hooks";

export interface LogContext {
  userId?: number;
  adminId?: number;
}

const storage = new AsyncLocalStorage<LogContext>();

// The Express boundary: everything downstream of the middleware that calls
// this shares ONE mutable store for the life of the request - including an
// auth middleware that runs later in the chain.
export function runWithLogContext<T>(fn: () => T): T {
  return storage.run({}, fn);
}

// Called by the identity-verifying middleware (authenticate) - mutates the
// same store runWithLogContext created, however deep in the router tree.
export function setLogContext(patch: LogContext): void {
  const store = storage.getStore();
  if (store) Object.assign(store, patch);
}

export function getLogContext(): LogContext | undefined {
  return storage.getStore();
}

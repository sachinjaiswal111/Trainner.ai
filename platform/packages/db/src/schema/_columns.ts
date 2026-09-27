import { timestamp } from "drizzle-orm/pg-core";

// Every table in schema.js carries created_at/updated_at (timestamptz, not
// null, default now). A function (not a shared object) so each table gets
// fresh column builders. updated_at is bumped by drizzle on every update().
export const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// Append-only log tables only have created_at.
export const createdAt = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

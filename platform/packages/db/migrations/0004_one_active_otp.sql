-- auth_otps: at most ONE active (unconsumed) code per recipient + purpose.
-- Step 1: void existing duplicates first, or the unique index can't be built.
-- Keeps the newest per recipient+purpose, using the same order as
-- findLatestUnconsumedOtp (created_at DESC, id DESC), so the code a user may
-- still be typing stays valid.
UPDATE "auth_otps" AS a SET "consumed_at" = now()
WHERE a."consumed_at" IS NULL
  AND EXISTS (
    SELECT 1 FROM "auth_otps" AS b
    WHERE b."recipient" = a."recipient"
      AND b."purpose" = a."purpose"
      AND b."consumed_at" IS NULL
      AND (b."created_at" > a."created_at" OR (b."created_at" = a."created_at" AND b."id" > a."id"))
  );--> statement-breakpoint
-- Step 2: the DB-level guarantee (partial index: consumed rows are not constrained).
CREATE UNIQUE INDEX "one_active_otp" ON "auth_otps" USING btree ("recipient","purpose") WHERE "auth_otps"."consumed_at" IS NULL;

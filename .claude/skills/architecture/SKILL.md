---
name: architecture
description: Trainerr.ai monorepo code architecture rules - tooling, shared packages, per-app folder structure, DB access rules, auth design, schema deviations and open decisions. Load before implementing any code change in platform/.
---

This skill is the canonical, up-to-date reference for how code in platform/ is
organized. If it conflicts with the codebase, treat the codebase as reality and
flag the conflict. (placeholders: `<scope>` = `trainerr`).

## Monorepo tooling
- pnpm workspaces (never npm/yarn), rooted at `platform/`. No Turborepo/Nx: `pnpm -r run <script>`.
- Node >= 20. `.npmrc` has `enable-pre-post-scripts=true` (REQUIRED - every `prebuild` typechecks).
- Root scripts: `build`, `build:backend` (PB + SSLW and their deps), `dev` (parallel; `predev` starts docker + frees 4000/4002), `lint`, `typecheck`.
- docker-compose: project name pinned to `trainerr` (the folder is called `platform`, which
  collided with another local project's compose stack and destroyed its container once).
  Services: `postgres:16` on **host port 5433** (a native Postgres owns 5432 on the dev
  machine) and `localstack:3` (SQS) on 4566. Init script creates `trainer-events-queue` + `trainer-events-dlq`.

| App | Package | Port |
|---|---|---|
| apps/platform-backend | @trainerr/platform-backend | 4000 |
| apps/search-service-worker | @trainerr/search-service-worker | 4002 (local only) |
| apps/frontend | @trainerr/frontend | 5173 |

No gateway app. "SQS" in product-idea.txt = queue infra, not an app.

## Build tooling
- tsup builds everything; `prebuild` = `tsc --noEmit`. `dev` = `tsx watch`.
- Packages: `dts: true`. Apps: no dts, and their tsconfig sets `declaration: false` +
  `declarationMap: false` (otherwise inferred Express handler types fail with TS2742).
- Never set `rootDir` (base `paths` maps `@trainerr/*` to sibling `src/index.ts` for Go-to-Definition).

## Shared packages
| Package | Contents | Used by |
|---|---|---|
| tsconfig / eslint-config | base.json / flat config | all |
| enums | `as const` vocabularies mirroring schema.js `enum(...)`s + `enumValues()` helper | db, types, whatsapp, apps |
| permissions | `ADMIN_ROLE` (SUPER_ADMIN, ADMIN, VERIFIER), `ADMIN_ROLES` | db, types, PB, FE |
| types | FE<->API DTOs (Zod) + entities, `API_ERROR_CODE`, envelope types, `phoneSchema` (E.164), SQS `trainerEventMessageSchema` | all |
| logger | winston factory + AsyncLocalStorage log context (userId, adminId) | Node apps |
| tracing | OTel init/withSpan/trace-context propagation | Node apps, dal |
| http | response envelope, AppError family, validate, asyncHandler, error handler (also maps malformed JSON → 400), constraint helpers | Node apps |
| db | Drizzle schema (all schema.js tables), client, migrations, `db:seed` | dal ONLY |
| dal | the only code that queries; repositories + row types for every table | PB, SSLW |
| sqs | thin SQS wrapper | PB (producer), SSLW |
| crypto | safeEqual, hmacSha256Hex, generateNumericCode, signing | PB |
| whatsapp | provider-agnostic `WhatsAppSender` (`sendOtp` resolves only when the provider accepted, else throws `WhatsAppDeliveryError`); drivers `console` (dev only, logs "NOT SENT", refuses production) and `wati` (see Trainer WhatsApp verification) | PB |
| ui | shadcn primitives (button, input, label, card, sonner) + icon/toast/date/clipboard wrappers | FE |

`@trainerr/email` (SES) from the blueprint is intentionally not created yet (nothing uses it).

## Hard rule: no app talks to the database directly
Only `@trainerr/dal` imports `@trainerr/db`. Repos: every fn wrapped in
`withSpan("db.<table>.<fn>")`, optional trailing `db` param for transactions
(`withTransaction`). Conflicts detected via named constraints + `assertNoUniqueViolation`, never pre-check queries.

## DB schema (packages/db)
- Mirrors `schema.js` exactly: `serial` PKs, `trainers.user_id` is PK+FK and every
  `trainer_id` references `trainers.user_id`, timestamptz `created_at/updated_at`
  (`updated_at` auto-bumped via `$onUpdate`), `date` columns in string mode, numeric → string.
- schema.js `enum(...)` → native `pgEnum` (values from `@trainerr/enums`). Plain-text
  "enums" (e.g. `audience_level`) stay `text` + `.$type<>()`.
- Naming (Postgres truncates identifiers > 63 chars silently, so everything is named explicitly):
  `uq_<table>_<col>`, `idx_<table>_<col>`, `fk_<table>_<col>` (via `foreignKey({ name })`,
  never inline `.references()`), `chk_<table>_<col>`. Each unique has a `<TABLE>_CONSTRAINTS` entry with a user-facing message.
- Index on every FK column. `CHECK proficiency_level BETWEEN 1 AND 5` on trainer_skills.
- Booleans without a nullability marker in schema.js are `NOT NULL DEFAULT false`.
- Drizzle 0.45 / drizzle-kit 0.31 (newer than the blueprint's 0.33, for `check()` support). Upgrade together.
- Workflow: edit schema → `pnpm --filter @trainerr/db db:generate --name <name>` → review SQL → `db:migrate`.
- `db:seed` (idempotent): admin_roles, strict_enum_delivery_modes (online, offline).

### Additions beyond schema.js (auth only)
- `admins.user_id` (FK users, unique) - an admin logs in AS a users row.
- `users.token_version` (int, default 0) - bump to revoke all refresh tokens.
- `users.phone_verified_at` (timestamptz null).
- `auth_otps` table (phone, purpose `otp_purpose` enum, code_hash, expires_at, attempts, consumed_at).
  Purposes: `password_set`, `password_reset` (admin - `ADMIN_OTP_PURPOSES`, the only ones the
  admin DTO accepts) and `trainer_auth` (trainer onboarding step 1, migration `0001`).
- `users.trainer_account_status` / `buyer_account_status` are nullable.

## Auth (admin-only for now)
- Login = `users.phone` + `users.password` (bcrypt via bcryptjs, cost 12).
- WhatsApp OTP only for first-time password set (`password_set`, only when no password) and
  reset (`password_reset`, only when a password exists). OTP stored as HMAC (`OTP_HASH_SECRET`),
  TTL 300s, max 5 attempts, 60s resend cooldown, newest code invalidates older ones.
- `/otp/request` always returns the same 200 (no enumeration). Login uses a dummy bcrypt
  compare on unknown phones. Login returns `AUTH_PASSWORD_NOT_SET` for an admin with no password.
- `/password/set`: consume OTP + set hash + bump token_version + sign tokens in ONE transaction.
- Tokens: access RS256 (payload `{ userId, adminId, role }`, 15 min), refresh HS256 with
  tokenVersion (7 days) sent ONLY as httpOnly cookie `trainerr_rt`, Path `/api/v1/auth`
  (dev: SameSite=Lax; prod: SameSite=None + Secure). `/refresh` rotates both.
- RBAC: one role per admin (`admins.role_id` → `admin_roles`). `requireRole(...)` only. No
  tenants, no `checkPermission`/`user_permissions` (add when delegable permissions are needed).
- First admin: `pnpm --filter @trainerr/platform-backend seed:super-admin --phone +91... --email ... --name "..."`.

## Shared FE<->BE contracts
Every endpoint's request DTO (Zod) + response entity lives once in `@trainerr/types`; PB `dto/`
re-exports it, FE `*.api.ts` imports it. Never hand-type a parallel interface.

## API error codes
`API_ERROR_CODE` in `@trainerr/types`. Message may change, code may not. Current auth codes:
AUTH_REQUIRED, AUTH_TOKEN_INVALID, AUTH_REFRESH_INVALID, AUTH_INVALID_CREDENTIALS,
AUTH_PASSWORD_NOT_SET, OTP_INVALID, OTP_EXPIRED, OTP_TOO_MANY_ATTEMPTS, FORBIDDEN,
OTP_RESEND_COOLDOWN (429, `errors[0] = { retryAfterSeconds }`), WHATSAPP_DELIVERY_FAILED (503).

## Trainer WhatsApp verification (trainer onboarding step 1)
Only step 1 exists: number → WhatsApp OTP → verified → FE navigates on. No trainer/user
records are created, nothing is persisted beyond `auth_otps`.
- PB module `app/trainer-verification/`, mounted at `/api/v1/trainer-verification` (public):
  - `POST /otp/request { whatsappNumber }` (E.164) → `{ expiresInSeconds, resendAvailableInSeconds }`.
    Within cooldown → 429 OTP_RESEND_COOLDOWN (not silent - FE shows a countdown). Send
    failure → the code is voided (consumed) and 503 WHATSAPP_DELIVERY_FAILED; never "sent".
    The success message says "not sent on WhatsApp" when `WHATSAPP_DRIVER=console`.
  - `POST /otp/verify { whatsappNumber, otp }` → `{ whatsappNumber, verificationToken, expiresInSeconds }`.
    Errors: OTP_INVALID (wrong/none/reused), OTP_EXPIRED, OTP_TOO_MANY_ATTEMPTS.
- OTP: 6 digits (`generateNumericCode`, crypto `randomInt`), stored as HMAC (`OTP_HASH_SECRET`,
  admin's `hashOtp`), same TTL/attempts/cooldown env as admin, newest code invalidates older ones.
  `TRAINER_OTP_REGEX` in `@trainerr/types` is shared by the DTO and the FE form.
- Concurrency: an attempt is reserved atomically BEFORE comparing
  (`authOtpsRepository.reserveOtpAttempt`: `UPDATE ... WHERE attempts < max AND consumed_at IS NULL`),
  so parallel guesses can't exceed the limit; `consumeOtp` (conditional UPDATE) makes only one
  correct submission win. No transaction needed - each step is one statement.
- Separation from admin auth: own purpose, own routes, no user/admin lookup (so no account
  enumeration), no session, no admin JWT/cookie; admin `/auth/otp/request` rejects `trainer_auth`.
- Verification token = proof, not a session: HS256 JWT `{ whatsappNumber, purpose: "trainer_whatsapp_verified" }`
  signed with `TRAINER_VERIFICATION_SECRET` (≠ admin secrets), TTL `TRAINER_VERIFICATION_TOKEN_TTL_SECONDS`
  (default 1800). `verifyTrainerVerificationToken(token)` returns the number or throws (bad signature,
  expired, wrong purpose). NOT yet consumed by any endpoint - the next onboarding step must call it.
- FE: `/trainer/verify-whatsapp` (two-step page) → `/trainer/onboarding` (PLACEHOLDER, guarded by
  `requireTrainerWhatsAppVerified`). Token lives only in `stores/trainer-verification.store.ts`
  (memory; a reload drops it and the guard sends the user back to verify).
- WATI driver: `POST {WATI_API_ENDPOINT}/api/v2/sendTemplateMessage?whatsappNumber=<E.164 without +>`,
  `Authorization: Bearer WATI_ACCESS_TOKEN`, body `{ template_name, broadcast_name, parameters:[{ name, value: code }] }`;
  failure = non-2xx, `result !== true`, `isValidWhatsAppNumber === false`, receiver errors, or network/timeout (10s).
  Env when `WHATSAPP_DRIVER=wati`: WATI_API_ENDPOINT, WATI_ACCESS_TOKEN, WATI_OTP_TEMPLATE_NAME,
  WATI_OTP_TEMPLATE_PARAM_NAME (required), WATI_BROADCAST_NAME (default trainerr_otp).
  Built from WATI's public docs; NEVER tested against a real WATI account. The driver is app-wide,
  so admin OTPs use the same template - it must be worded generically.
- Tests: vitest in PB (`pnpm --filter @trainerr/platform-backend test`, fake in-memory repo) and
  `@trainerr/whatsapp` (`fetch` mocked).
- Dev gotcha: Vite pre-bundles `@trainerr/types` (bucket 1). After rebuilding it, restart
  `vite` with `--force` or a running dev server keeps serving the stale copy.

## Distributed tracing
`initTracing()` runs first in `src/instrumentation.ts` (PB), `src/local/instrumentation.ts`
and `src/lambda/handler.ts` (SSLW, `simple` span processor), then dynamic-imports the rest.
No OTLP endpoint → spans print to stdout. PB's `publishTrainerEvent` injects trace context into the SQS message.

## platform-backend folder structure
```
src/ instrumentation.ts server.ts app.ts config/env.config.ts logger/
     middlewares/ (authenticate, require-role, not-found, verify-service-communication-secret)
     utils/ (whatsapp.ts singleton, trainer-events.ts SQS producer - unused until trainer CRUD)
     app/<module>/ <module>.routes.ts dto/ controllers/ services/ utils/  (modules: auth, trainer-verification)
scripts/ generate-keypair.ts seed-super-admin.ts
```
Routes wire paths only; controllers shape req/res (and cookies); services are framework-agnostic.

## search-service-worker
Local: Express `/health` + SQS long-poll (5s backoff on receive errors). Prod: Lambda
(`dist/lambda/handler.js`, everything bundled) + CDK stack in `infra/` (queue + DLQ,
batchSize 1, reportBatchItemFailures). Shared core `consumer/process-message.ts` validates
`trainerEventMessageSchema`; invalid messages are acked and dropped. `services/trainer-index.service.ts` is a STUB.

## frontend
- Vite 8 + React 19, Tailwind v4, `@trainerr/ui` source-aliased (bucket 2); `types`/`enums`/`permissions` consumed as built dist via `optimizeDeps.include` (bucket 1 - build packages before `vite dev`).
- Dev proxy `/api/v1` → `:4000` UNCHANGED (the refresh cookie Path must match what the browser sees).
- Access token is memory-only (zustand); `main.tsx` restores the session by calling `/auth/refresh` before importing the router. Single-flight refresh in `lib/auth-refresh.ts`.
- Routes: `/login`, `/set-password?purpose=&phone=`, `/dashboard` (all admin roles, inside `AppShell`),
  `/trainer/verify-whatsapp`, `/trainer/onboarding` (placeholder), `/unauthorized`, `*`.
- `react-hooks` lint: use `useWatch`, not `form.watch()`.

## Cross-cutting conventions
Zod everywhere; functional style; `{ success, message, data }` envelope; `/health` on every
HTTP app; winston only (no console.log in app code); one `.env` per app (APP_ENV inside),
`.env.example` committed with placeholders; wrap vendor libs; no `req`/`res` in services.

## Still open (not yet decided - check with the user before assuming)
- `enum_cities.lat/long` are `integer` in schema.js (kept as-is); probably should be `numeric`.
- Canonical ONLINE city row needs a `state_id` (NOT NULL) - which sentinel state/country?
- Values for strict_enum_sectors / strict_enum_employment_types / strict_enum_url_material_type,
  and the free-text proof_type / verification_status / event_type / verification_type / status / source.
- Uniqueness on link tables (e.g. trainer_skills (trainer_id, skill_id)) - not in schema.js, not added.
- FK ON DELETE behaviour (currently default NO ACTION everywhere).
- Search engine for SSLW (OpenSearch / Typesense / Meilisearch / Postgres FTS).
- WATI in production: needs a tenant, access token and an approved OTP template (and a decision
  on one shared template vs. separate admin/trainer templates - separate needs new code).
- Trainer auth beyond onboarding step 1 (trainer session/login, trainer records, who consumes the
  verification token) - not decided.

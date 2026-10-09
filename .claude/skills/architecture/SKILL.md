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
| crypto | safeEqual, generateNumericCode, signing | PB |
| whatsapp | provider-agnostic `WhatsAppSender` (`sendOtp` resolves only when the provider accepted, else throws `WhatsAppDeliveryError`); drivers `console` (dev only, logs "NOT SENT", refuses production) and `wati` (see Trainer WhatsApp verification) | PB |
| email | provider-agnostic `EmailSender` (`send({ to, subject, text, html? })` resolves only when the provider accepted, else throws `EmailDeliveryError`); knows nothing about OTPs. Drivers `console` (dev only, logs "NOT SENT", refuses production) and `ses` (AWS SESv2 `SendEmail`, `@aws-sdk/client-sesv2`, same v3 line as client-sqs) | PB |
| ui | shadcn primitives (button, input, label, card, sonner) + icon/toast/date/clipboard wrappers | FE |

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
- `admins.user_id` (FK users, unique) - an admin's session belongs to a users row.
- `users.token_version` (int, default 0) - bump to revoke all refresh tokens.
- `users.phone_verified_at` (timestamptz null).
- `auth_otps` table (recipient, purpose `otp_purpose` enum, code, expires_at, attempts, consumed_at).
  `recipient` = lowercased admin email (`admin_login`) or E.164 WhatsApp number (`trainer_auth`).
  **`code` is PLAINTEXT - a TEMPORARY V1 decision (mentor, to ease debugging); hash it again before
  production.** It is still a credential: never in API responses or logs (only the dev console
  drivers print it). Migration `0002` renamed phone->recipient, code_hash->code, replaced the
  `password_set`/`password_reset` purposes with `admin_login` and deleted outstanding OTP rows.
- `users.trainer_account_status` / `buyer_account_status` are nullable.

## Auth (admin-only for now)
- Admin sign-in = `admins.email` + an OTP emailed to it. No admin password login (the old phone +
  password and `/password/set` flows were removed). `users.password` stays in the schema for future user login.
- `POST /auth/otp/request { email }` -> always 200 `{ expiresInSeconds, resendAvailableInSeconds }`
  for unknown emails and within the 60s cooldown (silent - no enumeration). Purpose `admin_login`,
  6 digits, TTL 300s, newest code invalidates older ones. Delivery failure for a real admin -> code
  voided + 503 EMAIL_DELIVERY_FAILED (never reported as sent; this one case does reveal that the
  email is an admin). Console driver -> success message says "not emailed".
- `POST /auth/login { email, otp }` -> session. Same reserve-attempt-then-compare + conditional
  consume as trainer verification (max 5 attempts, one-time use, replay-safe); unknown email =
  OTP_INVALID like a wrong code; only `admin_login` OTPs are read.
- Email env: `EMAIL_DRIVER` (console|ses, default console), `EMAIL_FROM_ADDRESS` (required for ses,
  must be a verified SES identity), `EMAIL_FROM_NAME` (default Trainerr), `SES_REGION` (default
  AWS_REGION), `SES_CONFIGURATION_SET`, `SES_ACCESS_KEY_ID`/`SES_SECRET_ACCESS_KEY` (optional pair;
  unset = AWS default credential chain). SES request timeout 10s (SDK retries transient errors on the
  same send - still one OTP per request). SES driver unit-tested with a mocked client only; NEVER
  tested against a real SES account / verified sender.
- Future user (trainer/buyer) login - NOT implemented: password OR email OTP, both issuing the same
  access/refresh token mechanism. Blocked on user/trainer account creation (later onboarding steps).
- Tokens: access RS256 (payload `{ userId, adminId, role }`, 15 min), refresh HS256 with
  tokenVersion (7 days) sent ONLY as httpOnly cookie `trainerr_rt`, Path `/api/v1/auth`
  (dev: SameSite=Lax; prod: SameSite=None + Secure). `/refresh` rotates both.
- RBAC: one role per admin (`admins.role_id` → `admin_roles`). `requireRole(...)` only. No
  tenants, no `checkPermission`/`user_permissions` (add when delegable permissions are needed).
- First admin: `pnpm --filter @trainerr/platform-backend seed:super-admin --email ... --name "..." [--phone +91...]`.

## Shared FE<->BE contracts
Every endpoint's request DTO (Zod) + response entity lives once in `@trainerr/types`; PB `dto/`
re-exports it, FE `*.api.ts` imports it. Never hand-type a parallel interface.

## API error codes
`API_ERROR_CODE` in `@trainerr/types`. Message may change, code may not. Current auth codes:
AUTH_REQUIRED, AUTH_TOKEN_INVALID, AUTH_REFRESH_INVALID, OTP_INVALID, OTP_EXPIRED,
OTP_TOO_MANY_ATTEMPTS, FORBIDDEN, OTP_RESEND_COOLDOWN (429, `errors[0] = { retryAfterSeconds }`),
WHATSAPP_DELIVERY_FAILED (503), EMAIL_DELIVERY_FAILED (503).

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
- OTP: 6 digits (`generateNumericCode`, crypto `randomInt`), stored in PLAINTEXT (temporary V1, see
  auth_otps), compared with `safeEqual` (constant-time), same TTL/attempts/cooldown env as admin,
  newest code invalidates older ones. `OTP_LENGTH`/`OTP_REGEX`/`otpSchema` in `@trainerr/types`
  are shared by both flows' DTOs and FE forms.
- Concurrency: an attempt is reserved atomically BEFORE comparing
  (`authOtpsRepository.reserveOtpAttempt`: `UPDATE ... WHERE attempts < max AND consumed_at IS NULL`),
  so parallel guesses can't exceed the limit; `consumeOtp` (conditional UPDATE) makes only one
  correct submission win. No transaction needed - each step is one statement.
- Separation from admin auth: own purpose, own routes, no session, no admin JWT/cookie; admin
  `/auth/login` only reads `admin_login` OTPs and `/otp/verify` only `trainer_auth`. No account lookup
  before the code is verified (no enumeration via the request endpoint).
- Verification token = proof, not a session: HS256 JWT
  `{ whatsappNumber, user, isOnboarded, purpose: "trainer_whatsapp_verified" }` signed with
  `TRAINER_VERIFICATION_SECRET` (≠ admin secrets; admin access tokens are RS256 + `{ userId, adminId, role }`),
  TTL `TRAINER_VERIFICATION_TOKEN_TTL_SECONDS` (default 1800). After a successful verify the PB looks up
  `trainers.whatsapp_number`: found -> `user` = trainers.user_id, `isOnboarded` = onboarding_status
  === completed; not found -> `user: null, isOnboarded: false`. Nothing is created.
  `verifyTrainerVerificationToken(token)` returns `{ whatsappNumber, user, isOnboarded }` or throws (bad
  signature, expired, wrong purpose, malformed claims). NOT yet consumed by any endpoint - the next
  onboarding step must call it and handle `user: null` (= create the users + trainers rows with
  `whatsapp_number` = the verified number). The claims are not in the HTTP response.
- FE: `/trainer/onboarding` = layout `app/trainer-onboarding/Onboarding.tsx` (sticky `OnboardingHeader`
  + `OnboardingProgress` stepper, 7 steps; compact bar below md) with one child route per BUILT step:
  `/verify-whatsapp` (1) → `/resume-upload` (2) → `/review` (3, DummyPage). Steps live in `onboarding-steps.ts`
  (`step` = trainers.current_onboarding_step; `path` undefined = not built yet). The index route and
  async `requireOnboardingStep(n)` guard read the draft's `currentOnboardingStep` via the query cache.
  Step pages compose `components/` (PageTitle, OnboardingCard, FormField, StepFooter, OtpInput) with
  the brand tokens in globals.css (`brand`, `ink`, `surface*`, `outline`, `shadow-premium`).
  `/trainer/verify-whatsapp` redirects to `/trainer/onboarding`. OTP uses the REAL trainer-verification
  API; the verification token lives only in `stores/trainer-verification.store.ts` (memory).
- Onboarding data API = one GET (load) + one PUT (save, UPSERT - backend decides create vs update)
  per step: `/trainer-onboarding/steps/<verify|resume|...>`, each with its own react-query key
  (`api/trainer-onboarding/onboarding-step.keys.ts`) and `*.queries.ts`. Each page prefills from its
  own GET, so going back shows what was given. Saving moves the step forward, never back, then
  reloads `/auth/me`. Contracts in `@trainerr/types` (`verify-step.dto.ts`, `resume-step.dto.ts`).
  Data model (user decision, 09 Oct): step 1 creates the USERS row; the FIRST step-2 save creates the
  TRAINERS row (trainers.user_id). `/auth/me` onboardingStep: trainers row -> its step, else email
  saved ? 2 : 1.
- Step 2 (`pages/ResumeUpload.tsx`): file (uploaded on select via `POST /trainer-onboarding/resume-upload`,
  multipart) and/or pasted text (>= 40 chars) and/or LinkedIn link; "Build my profile" or "Skip"
  (only while nothing is saved) -> PUT -> step 3 = `/trainer/onboarding/review`, which renders the
  DummyPage until step 3 is designed.
- All of it is served by `src/dummyapi/` (see the frontend section); `need.api.ts` lists the endpoints.
- WATI driver: `POST {WATI_API_ENDPOINT}/api/v2/sendTemplateMessage?whatsappNumber=<E.164 without +>`,
  `Authorization: Bearer WATI_ACCESS_TOKEN`, body `{ template_name, broadcast_name, parameters:[{ name, value: code }] }`;
  failure = non-2xx, `result !== true`, `isValidWhatsAppNumber === false`, receiver errors, or network/timeout (10s).
  Env when `WHATSAPP_DRIVER=wati`: WATI_API_ENDPOINT, WATI_ACCESS_TOKEN, WATI_OTP_TEMPLATE_NAME,
  WATI_OTP_TEMPLATE_PARAM_NAME (required), WATI_BROADCAST_NAME (default trainerr_otp).
  Built from WATI's public docs; NEVER tested against a real WATI account. Only trainer OTPs use it now.
- Tests are LOCAL-ONLY (mentor: keep out of the PR), listed in `platform/.gitignore`: PB
  `trainer-verification.test.ts` + `auth.admin-otp.test.ts` (fake in-memory repo), `@trainerr/whatsapp`
  `wati.test.ts` (`fetch` mocked), `@trainerr/email` `ses.test.ts` (SES client mocked). Run with
  `pnpm --filter <pkg> test`; a fresh clone has none, so those `test` scripts find no files.
- Dev gotcha: Vite pre-bundles `@trainerr/types` (bucket 1). After rebuilding it, restart
  `vite` with `--force` or a running dev server keeps serving the stale copy.

## Trainer onboarding progress
- `trainers.onboarding_status` (`not_started`|`in_progress`|`completed`, default not_started) +
  `trainers.current_onboarding_step` (smallint 1-7, default 1, `chk_trainers_current_onboarding_step`),
  migration `0002`. `current_onboarding_step` is the ONLY stored progress; schema.js's
  `last_completed_step` was removed (mentor: derivable). `getLastCompletedOnboardingStep` in
  `@trainerr/types`: not_started -> 0, in_progress -> step - 1, completed -> 7 (the step stays at 7, no
  out-of-range sentinel). Resuming = continue at `current_onboarding_step`. Nothing writes these yet.

## Distributed tracing
`initTracing()` runs first in `src/instrumentation.ts` (PB), `src/local/instrumentation.ts`
and `src/lambda/handler.ts` (SSLW, `simple` span processor), then dynamic-imports the rest.
No OTLP endpoint → spans print to stdout. PB's `publishTrainerEvent` injects trace context into the SQS message.

## platform-backend folder structure
```
src/ instrumentation.ts server.ts app.ts config/env.config.ts logger/
     middlewares/ (authenticate, require-role, not-found, verify-service-communication-secret)
     utils/ (whatsapp.ts + email.ts singletons, trainer-events.ts SQS producer - unused until trainer CRUD)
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
- **BACKEND-FREE FOR NOW (user decision, 09 Oct):** every query imports from `src/dummyapi/` (localStorage
  users/sessions in `dummy-db.ts`, any OTP = `123456`); real `api/**/*.api.ts` files are kept but unused.
  The list of endpoints + contracts the FE needs (and which need backend changes) is
  `apps/frontend/need.api.ts` - append to it whenever a page needs a new endpoint.
- Session (all roles) = backend-owned httpOnly session cookie (user decision, 09 Oct). The FE stores NO
  token (no auth store, no Authorization header, no /auth/refresh): `apiClient` uses `withCredentials`.
  `GET /auth/me` IS the session: `meQuery` (react-query) resolves `Me | null` (401 -> null).
  `main.tsx`: (dev `?as=admin|buyer|trainer-done` signs in as a seeded dummy user) -> fetch `meQuery`,
  then imports the router. Sign-ins (admin login, trainer OTP verify) return `Me` -> `lib/session.ts
  startSession` caches it; logout -> `endSession`. Any other 401 -> `lib/session-expired.ts` signs out
  locally and redirects (admins -> `/admin-login`, others -> `/`).
- Login pages (user decision, 09 Oct): `/admin-login` = admins, email + OTP. `/login` = buyers + trainers
  (one role per account), WhatsApp number + password (default form) or "Use OTP to log in" (WhatsApp
  code): `POST /auth/user/password-login`, `/auth/user/otp/request`, `/auth/user/otp-login` -> `Me` +
  session cookie. Failures are generic (`INVALID_CREDENTIALS` / `OTP_INVALID`). Contracts in
  `@trainerr/types` `auth/user-login.dto.ts`, `passwordSchema` (min 8). The trainer's password is set at
  onboarding step 1 (with the email); the users row is created by the step-1 OTP verify.
  Shared FE bits: `components/OtpInput.tsx`, `components/PasswordInput.tsx`, `lib/phone.ts`.
- Roles: `USER_ROLE` / `UserRole` in `@trainerr/permissions` (admin roles + TRAINER + BUYER);
  `Me` in `@trainerr/types` (`auth/me.ts`).
- Routing = `GET /auth/me` (`routes/guards.ts homePathFor`): trainer -> `onboardingStep` 1..7 = that
  onboarding step, > 7 = `/trainer/home` (dummy page); buyer -> `/home` (placeholder); admins -> `/dashboard`.
  Signed out -> landing `/`. Trainer sign-in = onboarding step 1 WhatsApp OTP verify.
- Routes: `/` landing, `/admin-login`, `/dashboard` (admin roles, `AppShell`), `/home` (buyer),
  `/trainer/onboarding/*` (signed out or unfinished trainer), `/trainer/home`, `/unauthorized`, `*`.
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
  verification token) - not decided. User login (password | email OTP) is deferred until accounts exist.
- Re-hash OTPs before production (plaintext is V1-only).
- SES in production: verified sender identity/domain, SES production access (out of sandbox), IAM
  permission `ses:SendEmail`. Not yet provisioned or tested.

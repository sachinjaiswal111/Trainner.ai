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
  machine) and `localstack:3` (`SERVICES=sqs,s3`) on 4566. Init scripts (`scripts/localstack-init/`) create
  `trainer-events-queue` + `trainer-events-dlq` and the S3 bucket `trainerr-uploads`. LocalStack keeps no
  data across restarts (bucket recreated, files gone). The `.sh` scripts MUST have LF endings - with
  `core.autocrlf=true` a CRLF checkout makes LocalStack fail with "No such file or directory".
- Dev database = **Supabase** (user decision, 24 Oct): every `.env` `DATABASE_URL` (PB, SSLW, packages/db)
  points to the shared Supabase Postgres (transaction pooler, port 6543), so `db:migrate`/`db:seed` act on it
  directly. The docker `postgres` service is optional (local fallback only).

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
| file-upload | ALL multer config: `createFileUploader({ tempDir, fieldName, maxBytes, allowedExtensions, fileName })` (disk storage to a temp folder, 1 file, size/field limits, extension filter, utf8 names; client errors -> `FileUploadError`), `sanitizeFileName`, `detectFileKind` (magic bytes: pdf / docx(zip) / doc(OLE)), `removeTempFile`. multer v2. No HTTP/S3 knowledge | PB |
| s3 | `createS3Storage({ bucket, region, endpoint?, credentials? })` -> `FileStorage { upload (stream, overwrites same key), delete, getDownloadUrl(key, fileName, ttl) }` (presigned GET with `Content-Disposition: attachment`). `forcePathStyle` when `endpoint` is set (LocalStack). Errors -> `S3StorageError` (SDK error name only) | PB |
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

### Deviations from schema.js (onboarding; migration `0007`, schema.js updated to match)
- `trainers.first_name` is NULLABLE (the trainers row is created at resume upload, before a name exists).
- `trainers.onboarding_path` DEFAULT `self_serve`, `trainers.application_status` DEFAULT `submitted`.
- `enum_profile_link_type` seeded with `linkedin` (`PROFILE_LINK_TYPE` in `@trainerr/enums`, `db:seed`).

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
- User (trainer/buyer) registration + login live in `app/user-auth/` - see "User registration + login".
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
  `users.whatsapp_number` (`usersRepository.findUserOnboardingByWhatsappNumber`): a TRAINER user found ->
  `user` = users.id, `isOnboarded` = `isOnboardingCompleted(users.onboarding_step)`; not found (or not a
  trainer) -> `user: null, isOnboarded: false`. Nothing is created.
  `verifyTrainerVerificationToken(token)` returns `{ whatsappNumber, user, isOnboarded }` or throws (bad
  signature, expired, wrong purpose, malformed claims). NOT yet consumed by any endpoint - the next
  onboarding step must call it and handle `user: null` (= create the users row with
  `users.whatsapp_number` = the verified number). The claims are not in the HTTP response.
- FE: `/trainer/onboarding` = layout `app/trainer-onboarding/Onboarding.tsx` (sticky `OnboardingHeader`
  + `OnboardingProgress` stepper, 7 steps; compact bar below md) with one child route per BUILT step:
  `/verify-whatsapp` (1) → `/resume-upload` (2) → `/review` (3, DummyPage). Steps live in `onboarding-steps.ts`
  (`step` = users.onboarding_step; `path` undefined = not built yet). The index route and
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
  TRAINERS row (trainers.user_id). `/auth/me` onboardingStep = `users.onboarding_step` (no derivation).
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
- Tests are LOCAL-ONLY (mentor: keep out of the PR), ignored by glob in `platform/.gitignore`
  (`*.test.ts(x)`, `*.spec.ts(x)`, `__tests__/`): PB `trainer-verification.test.ts` +
  `auth.admin-otp.test.ts` (fake in-memory repo), `@trainerr/whatsapp` `wati.test.ts` (`fetch` mocked),
  `@trainerr/email` `ses.test.ts` (SES client mocked). Run with `pnpm --filter <pkg> test`; a fresh
  clone has none, so those `test` scripts find no files.
- Dev gotcha: Vite pre-bundles `@trainerr/types` (bucket 1). After rebuilding it, restart
  `vite` with `--force` or a running dev server keeps serving the stale copy.

## Onboarding progress + WhatsApp number (user decision, 24 Oct; migration `0003`, schema.js updated)
- `users.onboarding_step` (smallint NOT NULL default 1, `chk_users_onboarding_step` 1-8) is the ONLY
  stored progress, on EVERY user: 1..7 = step to resume, 8 = completed. No status column - the FE
  decides from the number. `@trainerr/types`: `ONBOARDING_FIRST_STEP` (1), `ONBOARDING_STEP_COUNT` (7),
  `ONBOARDING_COMPLETED_STEP` (8), `isOnboardingCompleted(step)`. Nothing writes it yet.
- Removed: `trainers.onboarding_status` (+ `onboarding_status` pgEnum, `ONBOARDING_STATUS` in
  `@trainerr/enums`, `getLastCompletedOnboardingStep`), `trainers.current_onboarding_step`,
  `trainers.whatsapp_number`, `trainers.whatsapp_same_as_phone`.
- `users.phone` renamed to `users.whatsapp_number` (`uq_users_whatsapp_number`, E.164) - the user's
  only number. `AdminMe.phone` (API contract) is unchanged and maps from it. `users.phone_verified_at`
  kept its name.

## Distributed tracing
`initTracing()` runs first in `src/instrumentation.ts` (PB), `src/local/instrumentation.ts`
and `src/lambda/handler.ts` (SSLW, `simple` span processor), then dynamic-imports the rest.
No OTLP endpoint → spans print to stdout. PB's `publishTrainerEvent` injects trace context into the SQS message.

## platform-backend folder structure
```
src/ instrumentation.ts server.ts app.ts config/env.config.ts logger/
     middlewares/ (authenticate, require-role, not-found, verify-service-communication-secret)
     utils/ (whatsapp.ts + email.ts singletons, trainer-events.ts SQS producer - unused until trainer CRUD)
     otp/ (shared OTP core, no routes - see below)
     app/<module>/ <module>.routes.ts dto/ controllers/ services/ utils/  (modules: AdminAuth, trainer-verification)
scripts/ generate-keypair.ts seed-super-admin.ts (seed-super-admin.ts is LOCAL-ONLY - gitignored, absent in a fresh clone)
```
Routes wire paths only; controllers shape req/res (and cookies); services are framework-agnostic.

### Shared OTP module `src/otp/` (user decision, 24 Oct)
One security core for every OTP use case (admin login, user login, password reset, trainer verify);
features keep their own rules (who may get a code, what success means). Import from `src/otp` only.
- `otp.types.ts` - `OTP_CHANNEL` (email | whatsapp), `OtpSender`, `RequestOtpInput/Result`, `VerifyOtpInput`.
- `otp.request.service.ts` `requestOtp({ recipient, channel, purpose })`: ONE tx =
  `authOtpsRepository.lockRecipientPurpose` (`pg_advisory_xact_lock(hashtext(recipient||'|'||purpose))`)
  -> cooldown check (via tx) -> RETURNS `{ status: "cooldown", retryAfterSeconds }` (caller picks silent
  200 vs 429), else void old + insert. Send runs OUTSIDE the tx -> on failure void code (own try/catch,
  logs only `{ otpId }`) + ALWAYS the channel 503 EMAIL_/WHATSAPP_DELIVERY_FAILED; else `{ status: "sent", ... }`.
  Never checks who the recipient is.
- DB guarantee: migration `0004` partial unique index `one_active_otp` on auth_otps (recipient, purpose)
  WHERE consumed_at IS NULL (after voiding older duplicates). The OLD AdminAuth/trainer request services
  have no lock: a concurrent duplicate request there now fails with 23505 (500) instead of creating a
  second active code - goes away once they switch to requestOtp.
- Recipient normalization lives in the DTO layer (`@trainerr/types` `common/recipient.ts`):
  `normalizeEmail` (trim + lowercase) behind `emailSchema`; `normalizePhone` (libphonenumber-js, default
  region IN, invalid rejected, outputs E.164) behind `phoneSchema` - so request and verify produce the same
  auth_otps key. Note: libphonenumber-js is a dependency of `@trainerr/types` (also bundled in the FE).
- Tests (local-only, gitignored, need local docker Postgres - `OTP_TEST_DATABASE_URL` overrides, never
  shared Supabase): `src/otp/recipient-normalization.test.ts`, `src/otp/otp.request.service.test.ts`.
- `otp.verify.service.ts` `verifyOtp({ recipient, purpose, code })`: latest unconsumed (purpose-filtered)
  -> OTP_EXPIRED -> reserveOtpAttempt BEFORE compare -> safeEqual -> conditional consume. Void on success.
- `channels/` email.channel.ts (wording per purpose, `Record<OtpPurpose>`), whatsapp.channel.ts (template,
  code only), index.ts (`otpSenders: Record<OtpChannel, OtpSender>`, NOT exported from the module).
  NO provider/config logic: console/SES/WATI drivers + config stay in `@trainerr/email` /
  `@trainerr/whatsapp`, built once from .env in `utils/email.ts` / `utils/whatsapp.ts`.
- NOT wired into any API yet: AdminAuth + trainer-verification services still have their own copies
  (to be switched over, then `AdminAuth/utils/admin-otp-email.ts` deleted).

## User registration + login (user decision, 24 Oct; migrations `0005`, `0006`)
PB module `app/user-auth/` mounted at `/api/v1/user/auth` (public): `user-auth.routes.ts` mounts one
self-contained folder per flow: `register/` and `login/`, each = `<flow>.routes.ts`, `<flow>.dto.ts`,
`<flow>.test.ts`, `controllers/` and `services/` with ONE FILE PER endpoint (register: `request-otp`,
`verify`; login: `password`, `request-otp`, `verify-otp`, e.g. `login/controllers/login.password.controller.ts`,
`login/services/login.password.service.ts`). Shared across flows: `user-auth/utils/` (`user-session.ts`
cookie, `already-registered.ts` 409, `user-account.ts` role + status).
Generic RS256 `signJwt`/`verifyJwt` (access key pair) live in ROOT `src/utils/jwt.ts`. Contracts in
`@trainerr/types` `auth/user-register.dto.ts` + `auth/user-login.dto.ts`.
- OTP is WhatsApp ONLY (recipient = E.164 number), purpose `register` (`OTP_PURPOSE.REGISTER`), both
  hardcoded. Uses the shared `src/otp` `requestOtp`/`verifyOtp` (first callers).
- `POST /register/request-otp { whatsappNumber, email, password (8-64), role: TRAINER|BUYER }` - the FULL
  form is validated first (nothing sent on 400) -> email or number already registered = 409
  `ALREADY_REGISTERED` (deliberate pre-check `existsUserByEmailOrWhatsappNumber`; reveals registration,
  user accepted) -> cooldown 429 `OTP_RESEND_COOLDOWN` -> send.
- `POST /register/verify` same body + `code` - validated BEFORE verifyOtp (bad body never burns the code)
  -> verifyOtp -> argon2id hash (`argon2` pkg) -> insert users (is_trainer/is_buyer + matching
  account status active from role, phone_verified_at = now, onboarding_step = column default 1).
  uq_users_email / uq_users_whatsapp_number violation -> 409 ALREADY_REGISTERED (the real guarantee).
- Session = httpOnly cookie `trainerr_session` ONLY (never in the body): RS256 JWT
  `{ userId, email, whatsappNumber, role, onboardingStep }` (= `UserMe` in `@trainerr/types`, snapshot at sign-in;
  onboardingStep is in the token (user decision, NOT read from the DB): every endpoint that moves the step
  RE-ISSUES the cookie - today only resume upload (`advanceOnboardingStep` returns the resulting step))
  signed with JWT_ACCESS_PRIVATE_KEY, TTL `USER_SESSION_TTL_SECONDS` (7d), Path `/`, same SameSite/Secure
  rules as the admin refresh cookie. No refresh token / logout yet. Every user sign-in answers
  `UserSessionInfo { userId, email, whatsappNumber, role, onboardingStep }` (was RegisteredUser);
  `setUserSessionCookie` signs only the UserMe fields.
- `src/middlewares/authenticate-user.middleware.ts` `authenticateUser` (user counterpart of admin
  `authenticate`): no cookie -> 401 AUTH_REQUIRED; bad signature / expired / wrong claim shape (Zod in
  `utils/user-session.ts verifyUserSessionToken`, so admin-shaped tokens from the same key pair fail) ->
  clears the cookie + 401 AUTH_TOKEN_INVALID; else `req.userSession` (UserMe). No DB call.
- `GET /user/auth/me` (defined inline in `user-auth.routes.ts`, user choice) -> `authenticateUser` ->
  200 UserMe (incl. onboardingStep) from the token only (no DB read). Admin `/auth/me` unchanged.
- Login (user decision, 24 Oct) under `/login`, WhatsApp number only, two independent ways (FE picks):
  - `POST /login/password { whatsappNumber, password }` -> argon2.verify; unknown number / no password /
    wrong password = same 401 `INVALID_CREDENTIALS` (unknown number still runs a dummy argon2 verify =
    same timing). No rate limit yet (later).
  - `POST /login/request-otp { whatsappNumber }` -> unknown number 404 `USER_NOT_REGISTERED` (deliberate,
    registration already reveals it) -> requestOtp WhatsApp, purpose `user_login` (migration `0006`) -> 429 cooldown.
  - `POST /login/verify-otp { whatsappNumber, code }` -> verifyOtp(user_login) -> re-read user -> session.
  - Role = is_trainer ? TRAINER : is_buyer ? BUYER : refused (admin-only rows). Only an ACTIVE account
    status for that role gets a session, else 403 FORBIDDEN - checked only AFTER password/code is proven
    (`utils/user-account.ts`). dal `findUserAuthByWhatsappNumber`.
  - `UserOtpLoginDto` field renamed `otp` -> `code` (FE dummy + LoginPage updated).
- `passwordSchema` max is now 64 (was 72 for bcrypt). `users.password` = argon2id.
- `@trainerr/http` `getUniqueViolationConstraint`/FK variant unwrap `err.cause` (Drizzle 0.45 wraps
  Postgres errors in DrizzleQueryError) - before this fix `assertNoUniqueViolation` never matched.
- Tests (local-only, gitignored, local docker Postgres): `app/user-auth/register/register.test.ts`,
  `app/user-auth/login/login.test.ts`; HTTP via `createApp().listen(0)` + fetch, WhatsApp sender mocked.

## File storage + resume upload (user decision, 24 Oct)
- Storage = S3 only (Cloudinary dropped). Dev = LocalStack S3 (`AWS_ENDPOINT_URL_OVERRIDE`, test keys);
  real S3 = remove the override + real keys + `S3_BUCKET` (+ create the bucket) - env only, no code change.
  Env: `S3_BUCKET` (default trainerr-uploads), `S3_REGION` (default AWS_REGION), `UPLOAD_TEMP_DIR`
  (default tmp/uploads, gitignored), `RESUME_DOWNLOAD_URL_TTL_SECONDS` (900).
- PB `src/utils/storage/`: `s3.ts` (`storage` singleton), `uploader.ts` (`resumeUploader` = file-upload
  configured: field `file`, RESUME_MAX_MB, RESUME_FILE_EXTENSIONS, temp name `<userId>_<sanitized original
  name>` - same name overwrites, user decision), `temp-dir.ts` (`prepareUploadTempDir` in server.ts:
  creates the folder, deletes crash leftovers).
- `POST /api/v1/trainer-onboarding/resume-upload` (module `app/trainer-onboarding/resume-upload/` with
  `controllers/` + `services/`): authenticateUser -> `requireUserRole(TRAINER)` (new middleware) -> multer
  -> controller (validates `uploadResumeDto { linkedinUrl? }` itself, inside try/finally that ALWAYS deletes
  the temp file). Multipart: `file` (PDF/DOC/DOCX only, .txt dropped) + optional `linkedinUrl`.
  Service: magic bytes must match the extension (400) -> S3 key `resumes/<userId>_resume.<ext>`
  (fixed: re-upload overwrites) -> 503 `FILE_UPLOAD_FAILED` on S3 error (nothing in DB) -> ONE tx:
  `ensureTrainerForUpdate` (creates trainers row on first upload + row lock), `source_resume_key`,
  single `trainer_resume_links` row (update or insert, is_current), LinkedIn row in `trainer_profile_links`
  (update or insert), `users.onboarding_step` advanced to 3 (forward only) -> DB failure deletes the S3
  object unless the key was already referenced -> type change (.pdf -> .docx) deletes the old object.
  201 `ResumeUploaded { resume: { key, name, size, type, downloadUrl, downloadUrlExpiresInSeconds }, linkedinUrl }`.
- `GET /api/v1/trainer-onboarding/resume-upload` (same auth + TRAINER role): `ResumeDetails` = the SAME
  shape as the POST answer (`resume: ResumeFile | null`, `linkedinUrl`) with a fresh signed link. Key +
  LinkedIn from the DB; name / size / type from S3 `HeadObject` (`FileStorage.getObjectInfo`). The original
  file name is stored as S3 metadata `original-name` (URI-encoded, user decision: no DB column); objects
  without it fall back to `resume.<ext>`. No trainers row -> 200 `{ resume: null, linkedinUrl: null }`;
  key in DB but object missing (LocalStack restart) -> resume null. Helpers in `resume-upload/utils/resume-file.ts`.
- PUT `/steps/resume` dropped (user decision): POST resume-upload is the only write. FE NOT switched
  (still the dummy, still says "TXT" in its copy).
- Tests (local-only, real LocalStack + local Postgres): `resume-upload.test.ts`, `file-upload.test.ts`, `s3.test.ts`.

## search-service-worker
Local: Express `/health` + SQS long-poll (5s backoff on receive errors). Prod: Lambda
(`dist/lambda/handler.js`, everything bundled) + CDK stack in `infra/` (queue + DLQ,
batchSize 1, reportBatchItemFailures). Shared core `consumer/process-message.ts` validates
`trainerEventMessageSchema`; invalid messages are acked and dropped. `services/trainer-index.service.ts` is a STUB.

## frontend
- Vite 8 + React 19, Tailwind v4, `@trainerr/ui` source-aliased (bucket 2); `types`/`enums`/`permissions` consumed as built dist via `optimizeDeps.include` (bucket 1 - build packages before `vite dev`).
- Dev proxy `/api/v1` → `:4000` UNCHANGED (the refresh cookie Path must match what the browser sees).
- **Going live endpoint by endpoint (was all dummy, user decision 09 Oct).** LIVE (real backend):
  `GET /user/auth/me` (`api/auth/me.queries.ts` -> `me.api.ts`) and trainer onboarding step 1 =
  REGISTRATION (`pages/VerifyWhatsApp.tsx` -> `api/user-auth/register.queries.ts`: request-otp with the whole
  form + role TRAINER, verify -> `startSession(UserSessionInfo)` -> step 2; 409 ALREADY_REGISTERED -> "Log in"
  link), and the buyer/trainer LOGIN page (`app/auth/pages/LoginPage.tsx` -> `api/auth/user-login.api.ts`:
  password, request-otp, verify-otp -> `startSession` -> `homePathFor`). Registered trainers start at onboarding_step 2. Step 1 stays open when signed in: it then shows the verified
  WhatsApp number (Verified badge) + email from /me, read-only, with Continue (was: redirect away). The dummy
  edit view + `PUT /steps/verify` are gone. Everything else
  ADMIN login is the only dummy left (`src/dummyapi/auth/auth.dummy.ts` + slim `dummy-db.ts`, OTP `123456`;
  every trainer/buyer dummy + `devSignInAs`/`?as=` + `verify-step.dto.ts` + ResumeStepData/saveResumeStepDto were
  deleted, 24 Oct). Logout is LIVE: `POST /user/auth/logout` (inline in user-auth.routes.ts, open, always 200,
  clears the cookie) <- `api/auth/logout.*` <- LogoutButton. Resume step (2) is LIVE:
  `pages/ResumeUpload.tsx` -> `api/trainer-onboarding/resume-step.api.ts` - a chosen file stays in page state, "Continue"
  sends ONE multipart POST (file + linkedinUrl), then reloads /me (cookie re-issued with step 3); a saved resume
  shows as a download link ("Replace" picks a new file); no new file + unchanged link = Continue just moves on;
  a changed link needs the file again. Paste-text and Skip removed; the AI "Build my profile" is v2.
  Consequence: dummy sign-ins survive only until a reload (/me is real).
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
  verification token) - not decided.
- Rate limiting for user password login (per number + IP) - agreed to do later.
- Re-hash OTPs before production (plaintext is V1-only).
- SES in production: verified sender identity/domain, SES production access (out of sandbox), IAM
  permission `ses:SendEmail`. Not yet provisioned or tested.

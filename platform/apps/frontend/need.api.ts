// APIs the frontend needs from platform-backend.
//
// Every endpoint below is currently served by a DUMMY in src/dummyapi/ (localStorage
// "DB", any OTP = 123456). Going live for one endpoint = add/adjust its
// src/api/<area>/<name>.api.ts (apiClient) and switch the import in the matching
// *.queries.ts.
//
// AUTH MODEL: the backend owns the session as an httpOnly cookie (set on sign-in,
// renewed/expired by the backend, cleared on logout). The frontend never stores or
// sends a token - apiClient uses withCredentials. GET /auth/me = "who is signed in";
// 401 from it = signed out. Any other 401 = session expired -> FE signs out locally.
//
// Contracts (request DTOs + response types) live in @trainerr/types - names below.
// Every response uses the { success, message, data } envelope; errors carry `code`
// (API_ERROR_CODE). Keep appending here as new pages need new endpoints.
//
// Not part of the type check (outside src/) - this is a living spec.

export interface NeededApi {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string; // relative to /api/v1
  auth: "public" | "session-cookie";
  request?: string; // @trainerr/types DTO
  response: string; // @trainerr/types entity (envelope `data`)
  errors?: string[];
  usedBy: string;
  dummy: string; // src/dummyapi/... stand-in
  status: "dummy" | "live" | "backend-change-needed";
  notes?: string;
}

export const NEEDED_APIS: NeededApi[] = [
  // ---------- Session (all roles) ----------
  {
    method: "GET",
    path: "/auth/me",
    auth: "session-cookie",
    response: "Me { userId, role: UserRole, name, email, whatsappNumber, onboardingStep }",
    errors: ["AUTH_REQUIRED (401) = not signed in (no / expired / revoked cookie)"],
    usedBy: "main.tsx bootstrap (once per page load), routes/guards.ts (every redirect), headers, dashboard",
    dummy: "dummyapi/auth/auth.dummy.ts getMe",
    status: "backend-change-needed",
    notes:
      "THE session check + routing source - replaces /auth/refresh (removed). Must answer 401 (not 200 { isLoggedIn: false }) when signed out. " +
      "The backend may renew the cookie here (sliding expiry). role = USER_ROLE (SUPER_ADMIN | ADMIN | VERIFIER | TRAINER | BUYER). " +
      "onboardingStep: trainers only (null otherwise); 1..7 = step to resume, > 7 (i.e. 8) = onboarding finished. " +
      "No trainers row yet (only step 1 done) -> 2 if users.email is saved, else 1; trainers row -> trainers.current_onboarding_step. " +
      "Today returns AdminMe (admins only, no onboarding step). " +
      "NOTE: DB keeps current_onboarding_step 1..7 + onboarding_status=completed - backend maps completed -> 8 (or we change the CHECK).",
  },
  {
    method: "POST",
    path: "/auth/logout",
    auth: "session-cookie",
    response: "null",
    usedBy: "components/logout-button.tsx (all roles)",
    dummy: "dummyapi/auth/auth.dummy.ts logout",
    status: "dummy",
    notes: "Clears the session cookie (JS can't - it's httpOnly). Must work for every role.",
  },

  // ---------- Admin sign-in ----------
  {
    method: "POST",
    path: "/auth/otp/request",
    auth: "public",
    request: "RequestOtpDto { email }",
    response: "AdminOtpRequested { expiresInSeconds, resendAvailableInSeconds }",
    errors: ["EMAIL_DELIVERY_FAILED (503)"],
    usedBy: "app/auth/pages/AdminLoginPage.tsx",
    dummy: "dummyapi/auth/auth.dummy.ts requestOtp",
    status: "dummy",
    notes: "Already live on the backend with this contract - only the FE import is switched to the dummy.",
  },
  {
    method: "POST",
    path: "/auth/admin-login",
    auth: "public",
    request: "AdminLoginDto { email, otp }",
    response: "Me (+ Set-Cookie: session cookie)",
    errors: ["OTP_INVALID", "OTP_EXPIRED", "OTP_TOO_MANY_ATTEMPTS"],
    usedBy: "app/auth/pages/AdminLoginPage.tsx",
    dummy: "dummyapi/auth/auth.dummy.ts login",
    status: "backend-change-needed",
    notes: "Today returns AuthSession { accessToken, admin: AdminMe }; FE now expects Me and no token in the body.",
  },

  // ---------- Buyer + trainer login (/login) ----------
  // One login page, one role per account, identified by WhatsApp number. Password form first,
  // "Use OTP to log in" switches to a WhatsApp code. Admins use /auth/admin-login instead.
  // Every failure is GENERIC - never reveal whether a number has an account.
  {
    method: "POST",
    path: "/auth/user/password-login",
    auth: "public",
    request: "UserPasswordLoginDto { whatsappNumber (E.164), password }",
    response: "Me (+ Set-Cookie: session cookie)",
    errors: ["INVALID_CREDENTIALS (401) - wrong number OR password, same answer for both"],
    usedBy: "app/auth/pages/LoginPage.tsx (password mode, default)",
    dummy: "dummyapi/auth/user-login.dummy.ts passwordLogin",
    status: "dummy",
    notes: "Only TRAINER / BUYER accounts. Compare against the bcrypt hash; rate-limit per number + IP. Not built on the backend.",
  },
  {
    method: "POST",
    path: "/auth/user/otp/request",
    auth: "public",
    request: "RequestUserOtpDto { whatsappNumber }",
    response: "UserOtpRequested { expiresInSeconds, resendAvailableInSeconds }",
    errors: ["OTP_RESEND_COOLDOWN (429, errors[0] = { retryAfterSeconds })", "WHATSAPP_DELIVERY_FAILED (503)"],
    usedBy: "app/auth/pages/LoginPage.tsx (OTP mode)",
    dummy: "dummyapi/auth/user-login.dummy.ts requestUserOtp",
    status: "dummy",
    notes: "Same 200 for unknown numbers (just send nothing). Own OTP purpose (e.g. `user_login`), not trainer_auth. Not built on the backend.",
  },
  {
    method: "POST",
    path: "/auth/user/otp-login",
    auth: "public",
    request: "UserOtpLoginDto { whatsappNumber, otp }",
    response: "Me (+ Set-Cookie: session cookie)",
    errors: ["OTP_INVALID (wrong code OR unknown number)", "OTP_EXPIRED", "OTP_TOO_MANY_ATTEMPTS"],
    usedBy: "app/auth/pages/LoginPage.tsx (OTP mode)",
    dummy: "dummyapi/auth/user-login.dummy.ts otpLogin",
    status: "dummy",
    notes: "Only TRAINER / BUYER accounts. Not built on the backend.",
  },

  // ---------- Trainer sign-in = onboarding step 1 ----------
  {
    method: "POST",
    path: "/trainer-verification/otp/request",
    auth: "public",
    request: "RequestTrainerOtpDto { whatsappNumber (E.164) }",
    response: "TrainerOtpRequested { expiresInSeconds, resendAvailableInSeconds }",
    errors: ["OTP_RESEND_COOLDOWN (429, errors[0] = TrainerOtpCooldownDetail)", "WHATSAPP_DELIVERY_FAILED (503)"],
    usedBy: "app/trainer-onboarding/pages/VerifyWhatsApp.tsx",
    dummy: "dummyapi/trainer-verification/trainer-otp.dummy.ts requestTrainerOtp",
    status: "dummy",
    notes: "Already live on the backend with this contract - only the FE import is switched to the dummy.",
  },
  {
    method: "POST",
    path: "/trainer-verification/otp/verify",
    auth: "public",
    request: "VerifyTrainerOtpDto { whatsappNumber, otp }",
    response: "Me (role TRAINER) (+ Set-Cookie: session cookie)",
    errors: ["OTP_INVALID", "OTP_EXPIRED", "OTP_TOO_MANY_ATTEMPTS", "409 if the number already belongs to a BUYER (one role per account)"],
    usedBy: "app/trainer-onboarding/pages/VerifyWhatsApp.tsx",
    dummy: "dummyapi/trainer-verification/trainer-otp.dummy.ts verifyTrainerOtp",
    status: "backend-change-needed",
    notes:
      "Verifying = trainer SIGN-IN. Known WhatsApp number -> that trainer's session (resume at their step); " +
      "new number -> create the USERS row only (the trainers row is created by the first PUT /steps/resume) and sign in. " +
      "Today returns TrainerWhatsAppVerified { verificationToken } (proof only, no session).",
  },

  // ---------- Trainer onboarding ----------
  // Pattern for EVERY step: GET /trainer-onboarding/steps/<step> loads that step's saved data
  // (the page prefills from it, so going back shows what was given), PUT saves it.
  // PUT is an UPSERT - the backend decides create vs update, the FE never has to.
  // Saving moves current_onboarding_step forward, never back (editing an old step keeps progress).
  {
    method: "GET",
    path: "/trainer-onboarding/steps/verify",
    auth: "session-cookie",
    response: "VerifyStepData { whatsappNumber, email | null, hasPassword }",
    errors: ["AUTH_REQUIRED (401)", "FORBIDDEN (403, not a trainer)"],
    usedBy: "app/trainer-onboarding/pages/VerifyWhatsApp.tsx (prefills the email when signed in)",
    dummy: "dummyapi/trainer-onboarding/onboarding-steps.dummy.ts getVerifyStep",
    status: "dummy",
    notes: "Reads the users row (step 1 data lives there). Not built on the backend.",
  },
  {
    method: "PUT",
    path: "/trainer-onboarding/steps/verify",
    auth: "session-cookie",
    request: "SaveVerifyStepDto { email, password? (min 8) }",
    response: "VerifyStepData",
    errors: ["AUTH_REQUIRED (401)", "FORBIDDEN (403, not a trainer)", "VALIDATION_FAILED (bad email, short password, no password yet)"],
    usedBy: "app/trainer-onboarding/pages/VerifyWhatsApp.tsx (then FE reloads GET /auth/me)",
    dummy: "dummyapi/trainer-onboarding/onboarding-steps.dummy.ts saveVerifyStep",
    status: "dummy",
    notes:
      "Saves users.email + users.password (bcrypt hash; the password is never returned - only hasPassword). " +
      "password required until one is set, optional afterwards (omitted = keep). /auth/me onboardingStep becomes 2. Not built on the backend.",
  },
  {
    method: "POST",
    path: "/trainer-onboarding/resume-upload",
    auth: "session-cookie",
    request: "multipart/form-data, field `file` (PDF/DOC/DOCX/TXT, max RESUME_MAX_MB = 5 MB)",
    response: "UploadedResume { key, name, size, type }",
    errors: ["AUTH_REQUIRED (401)", "FORBIDDEN (403, not a trainer)", "VALIDATION_FAILED (wrong type / too big)"],
    usedBy: "app/trainer-onboarding/pages/ResumeUpload.tsx (uploads as soon as a file is chosen)",
    dummy: "dummyapi/trainer-onboarding/onboarding-steps.dummy.ts uploadResume (keeps metadata only)",
    status: "dummy",
    notes:
      "Backend decides storage (object storage). Only uploads - the file is attached to the trainer by PUT /steps/resume " +
      "via `key`. Re-validate type/size server-side. Unattached uploads can be cleaned up later.",
  },
  {
    method: "GET",
    path: "/trainer-onboarding/steps/resume",
    auth: "session-cookie",
    response: "ResumeStepData { resume: UploadedResume | null, resumeText | null, linkedinUrl | null }",
    errors: ["AUTH_REQUIRED (401)", "FORBIDDEN (403, not a trainer)"],
    usedBy: "app/trainer-onboarding/pages/ResumeUpload.tsx (prefills the form)",
    dummy: "dummyapi/trainer-onboarding/onboarding-steps.dummy.ts getResumeStep",
    status: "dummy",
    notes: "No trainers row yet -> 200 with all null (not 404).",
  },
  {
    method: "PUT",
    path: "/trainer-onboarding/steps/resume",
    auth: "session-cookie",
    request: "SaveResumeStepDto { resumeKey | null, resumeText (min 40) | null, linkedinUrl (linkedin.com/in/...) | null }",
    response: "ResumeStepData",
    errors: ["AUTH_REQUIRED (401)", "FORBIDDEN (403, not a trainer)", "VALIDATION_FAILED (bad LinkedIn link, short text, unknown resumeKey)"],
    usedBy: "app/trainer-onboarding/pages/ResumeUpload.tsx - 'Build my profile' and 'Skip' (all null)",
    dummy: "dummyapi/trainer-onboarding/onboarding-steps.dummy.ts saveResumeStep",
    status: "dummy",
    notes:
      "UPSERT. First save CREATES the trainers row (trainers.user_id -> users.id), current_onboarding_step = 3; " +
      "later saves only update (step not moved back). All null = skipped. " +
      "Schema gaps: resume -> trainer_resume_links / trainers.source_resume_key; NO column yet for resumeText or the trainer's LinkedIn URL.",
  },
  // Steps 3..7 (review draft, teaching, availability, proof, preview): add GET + PUT
  // /trainer-onboarding/steps/<step> as each page's design lands.

  // ---------- Buyer ----------
  // Buyer sign-up: not designed yet (buyers log in at /login once they exist). GET /auth/me role = BUYER -> /home.
];

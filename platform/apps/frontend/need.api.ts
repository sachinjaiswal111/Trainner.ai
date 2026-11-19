// APIs the frontend needs from platform-backend.
//
// Each entry's `status` says whether it is LIVE or still served by a DUMMY in src/dummyapi/:
// today only ADMIN login (any OTP = 123456). Going live for an endpoint =
// add/adjust its src/api/<area>/<name>.api.ts (apiClient) and switch the import in the
// matching *.queries.ts.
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
    response: "Me { userId, role: UserRole, email, whatsappNumber, onboardingStep }",
    errors: ["AUTH_REQUIRED (401) = not signed in (no / expired / revoked cookie)"],
    usedBy: "main.tsx bootstrap (once per page load), routes/guards.ts (every redirect), headers, dashboard",
    dummy: "none (dummy getMe removed - the FE now calls GET /user/auth/me)",
    status: "backend-change-needed",
    notes:
      "THE session check + routing source - replaces /auth/refresh (removed). Must answer 401 (not 200 { isLoggedIn: false }) when signed out. " +
      "The backend may renew the cookie here (sliding expiry). role = USER_ROLE (SUPER_ADMIN | ADMIN | VERIFIER | TRAINER | BUYER). " +
      "onboardingStep: trainers only (null otherwise); 1..7 = step to resume, > 7 (i.e. 8) = onboarding finished. " +
      "Source: users.onboarding_step (1..8, 8 = completed) - return it as-is. " +
      "Today returns AdminMe (admins only, no onboarding step). Trainers/buyers use GET /user/auth/me (LIVE); " +
      "the admin session is not wired into the FE yet (admin login left for later).",
  },
  {
    method: "POST",
    path: "/user/auth/logout",
    auth: "session-cookie",
    response: "null",
    usedBy: "components/logout-button.tsx (api/auth/logout.queries.ts) - LIVE",
    dummy: "none",
    status: "live",
    notes: "Clears the httpOnly trainerr_session cookie. Always 200 (also without / with a broken cookie). Stateless JWT: a copied token stays valid until it expires.",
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
  // LIVE end to end (LoginPage -> api/auth/user-login.api.ts). Response = UserSessionInfo (seeds the Me cache) + cookie trainerr_session
  // (RS256 JWT { userId, email, whatsappNumber, role }) - same as registration. Read it back with GET /user/auth/me.
  {
    method: "POST",
    path: "/user/auth/login/password",
    auth: "public",
    request: "UserPasswordLoginDto { whatsappNumber, password }",
    response: "UserSessionInfo { userId, email, whatsappNumber, role, onboardingStep } (+ Set-Cookie trainerr_session)",
    errors: [
      "INVALID_CREDENTIALS (401) - unknown number, no password set OR wrong password, same answer",
      "FORBIDDEN (403) - right password but the account is not active",
    ],
    usedBy: "app/auth/pages/LoginPage.tsx (password mode, default)",
    dummy: "none (dummy removed)",
    status: "live",
    notes: "Only TRAINER / BUYER accounts. argon2id verify (dummy verify for unknown numbers = same timing). No rate limit yet (planned).",
  },
  {
    method: "POST",
    path: "/user/auth/login/request-otp",
    auth: "public",
    request: "RequestUserOtpDto { whatsappNumber }",
    response: "UserOtpRequested { expiresInSeconds, resendAvailableInSeconds }",
    errors: [
      "USER_NOT_REGISTERED (404) - no account with this number -> offer sign-up",
      "OTP_RESEND_COOLDOWN (429, errors[0] = { retryAfterSeconds })",
      "WHATSAPP_DELIVERY_FAILED (503)",
    ],
    usedBy: "app/auth/pages/LoginPage.tsx (OTP mode)",
    dummy: "none (dummy removed)",
    status: "live",
    notes: "OTP purpose user_login, WhatsApp only. 404 for unknown numbers is deliberate (registration already reveals it).",
  },
  {
    method: "POST",
    path: "/user/auth/login/verify-otp",
    auth: "public",
    request: "UserOtpLoginDto { whatsappNumber, code }",
    response: "UserSessionInfo { userId, email, whatsappNumber, role, onboardingStep } (+ Set-Cookie trainerr_session)",
    errors: ["OTP_INVALID", "OTP_EXPIRED", "OTP_TOO_MANY_ATTEMPTS", "FORBIDDEN (403, account not active)"],
    usedBy: "app/auth/pages/LoginPage.tsx (OTP mode)",
    dummy: "none (dummy removed)",
    status: "live",
    notes: "Only user_login codes are accepted (not register / trainer_auth).",
  },

  {
    method: "GET",
    path: "/user/auth/me",
    auth: "session-cookie",
    response: "UserMe { userId, email, whatsappNumber, role, onboardingStep }",
    errors: ["AUTH_REQUIRED (401) - no trainerr_session cookie", "AUTH_TOKEN_INVALID (401) - bad / expired token (cookie cleared)"],
    usedBy: "main.tsx bootstrap + routes/guards.ts (api/auth/me.queries.ts) - LIVE",
    dummy: "none",
    status: "live",
    notes: "Trainer/buyer only. Read from the session JWT alone (no DB call) - values are a snapshot from sign-in.",
  },
  // ---------- Trainer onboarding ----------
  // Step 1 = registration (POST /user/auth/register/*, below). Each later step: a GET that loads
  // its saved data (the page prefills from it, so going back shows what was given) + a POST that
  // saves it (the backend decides create vs update). Saving moves users.onboarding_step forward,
  // never back, and RE-ISSUES the session cookie (the step lives in the token).
  {
    method: "GET",
    path: "/trainer-onboarding/resume-upload",
    auth: "session-cookie",
    response: "ResumeDetails { resume: ResumeFile | null, linkedinUrl } - same shape as the POST answer",
    errors: ["AUTH_REQUIRED / AUTH_TOKEN_INVALID (401)", "FORBIDDEN (403, not a trainer)", "FILE_UPLOAD_FAILED (503, storage down)"],
    usedBy: "app/trainer-onboarding/pages/ResumeUpload.tsx (prefill; name = download link) - LIVE",
    dummy: "none (dummy removed)",
    status: "live",
    notes: "Nothing uploaded yet -> 200 { resume: null, linkedinUrl: null }. downloadUrl is a fresh signed link (downloads on click). Replaces GET /steps/resume.",
  },
  {
    method: "POST",
    path: "/trainer-onboarding/resume-upload",
    auth: "session-cookie",
    request: "multipart/form-data: field `file` (PDF/DOC/DOCX only, max RESUME_MAX_MB = 5 MB) + optional text field `linkedinUrl` (UploadResumeDto)",
    response: "ResumeUploaded { resume: { key, name, size, type, downloadUrl, downloadUrlExpiresInSeconds }, linkedinUrl }",
    errors: [
      "AUTH_REQUIRED / AUTH_TOKEN_INVALID (401)",
      "FORBIDDEN (403, not a trainer)",
      "VALIDATION_FAILED (400: no file, wrong type, content not a real PDF/DOC/DOCX, too big, bad LinkedIn link)",
      "FILE_UPLOAD_FAILED (503, storage down - retry)",
    ],
    usedBy: "app/trainer-onboarding/pages/ResumeUpload.tsx (uploads as soon as a file is chosen)",
    dummy: "none (dummy removed)",
    status: "live",
    notes:
      "LIVE end to end: ResumeUpload.tsx sends file + linkedinUrl on Continue. Creates the trainers row on the first upload, " +
      "saves the resume (S3 key resumes/<userId>_resume.<ext>, re-upload overwrites) + LinkedIn link, moves onboarding_step to 3. " +
      "downloadUrl = signed link that DOWNLOADS the file, valid downloadUrlExpiresInSeconds.",
  },
  // Step 3 (Profile details): basic-information + states/cities are LIVE and integrated (27 Oct) - removed
  // from this list (contracts: @trainerr/types basic-info.dto.ts). Add the next sections here as they are designed.
  // Step 3 - Work experience (+ countries, country states, employment types) is LIVE and integrated (28 Oct) -
  // removed from this list (contracts: @trainerr/types work-experience.dto.ts).
  // Step 4 (teaching) is LIVE (/trainer-onboarding/trainer-teaching, see the architecture skill).
  // Steps 5..7 (availability, proof, preview): add a GET + PUT pair as each page's design lands.

  // ---------- User registration (trainer/buyer) - LIVE on the backend ----------
  {
    method: "POST",
    path: "/user/auth/register/request-otp",
    auth: "public",
    request: "RegisterRequestOtpDto { whatsappNumber, email, password (8-64), role: 'TRAINER' | 'BUYER' }",
    response: "RegisterOtpRequested { expiresInSeconds, resendAvailableInSeconds }",
    errors: [
      "VALIDATION_FAILED (400, nothing sent)",
      "ALREADY_REGISTERED (409, email or number has an account -> go to login)",
      "OTP_RESEND_COOLDOWN (429, errors[0] = { retryAfterSeconds })",
      "WHATSAPP_DELIVERY_FAILED (503)",
    ],
    usedBy: "app/trainer-onboarding/pages/VerifyWhatsApp.tsx (onboarding step 1 = trainer registration, role TRAINER)",
    dummy: "none",
    status: "live",
    notes: "Code always goes to WhatsApp. The whole form is validated here so errors show before an OTP is sent.",
  },
  {
    method: "POST",
    path: "/user/auth/register/verify",
    auth: "public",
    request: "RegisterVerifyDto = RegisterRequestOtpDto + code (6 digits)",
    response: "UserSessionInfo { userId, email, whatsappNumber, role, onboardingStep }",
    errors: ["VALIDATION_FAILED (400, code NOT used)", "OTP_INVALID", "OTP_EXPIRED", "OTP_TOO_MANY_ATTEMPTS", "ALREADY_REGISTERED (409)"],
    usedBy: "app/trainer-onboarding/pages/VerifyWhatsApp.tsx (onboarding step 1 = trainer registration, role TRAINER)",
    dummy: "none",
    status: "live",
    notes: "201 + httpOnly cookie trainerr_session (RS256 JWT { userId, email, whatsappNumber, role }, 7 days, Path /). No token in the body. Read it back with GET /user/auth/me.",
  },

  // ---------- Buyer ----------
  // Buyer sign-up: not designed yet (buyers log in at /login once they exist). GET /auth/me role = BUYER -> /home.
];

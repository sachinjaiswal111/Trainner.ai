import {
  API_ERROR_CODE,
  RESUME_FILE_EXTENSIONS,
  RESUME_MAX_MB,
  type Me,
  type ResumeStepData,
  type SaveResumeStepDto,
  type SaveVerifyStepDto,
  type UploadedResume,
  type VerifyStepData,
} from "@trainerr/types";
import { USER_ROLE } from "@trainerr/permissions";
import { dummyError, dummyRespond } from "../dummy-client";
import { passwords, requireCurrentUser, resumeUploads, trainers, updateUser, type DummyTrainer } from "../dummy-db";

// DUMMY backend for trainer onboarding - one GET (load) + one PUT (save) per step.
// PUT is an upsert: the backend decides create vs update, so the frontend never
// has to. Saving a step moves the trainer to the next step but NEVER back (editing
// an earlier step keeps their progress). Endpoints + contracts: need.api.ts.

const RESUME_STEP = 2;

function currentTrainer(): Me {
  const user = requireCurrentUser(); // session cookie
  if (user.role !== USER_ROLE.TRAINER) throw dummyError(403, "Only trainers can onboard", API_ERROR_CODE.FORBIDDEN);
  return user;
}

/* ---------- step 1: verify ---------- */

const toVerifyStep = (me: Me): VerifyStepData => ({
  whatsappNumber: me.whatsappNumber ?? "",
  email: me.email,
  hasPassword: !!passwords.get(String(me.userId)),
});

// GET /trainer-onboarding/steps/verify
export async function getVerifyStep() {
  return dummyRespond(toVerifyStep(currentTrainer()));
}

// PUT /trainer-onboarding/steps/verify  { email, password? }  - saves users.email + the
// login password (required until one is set; omitted = keep the current one).
export async function saveVerifyStep(input: SaveVerifyStepDto) {
  const trainer = currentTrainer();
  const hasPassword = !!passwords.get(String(trainer.userId));
  if (!input.password && !hasPassword) {
    throw dummyError(400, "Create a password to continue", API_ERROR_CODE.VALIDATION_FAILED);
  }
  if (input.password) passwords.put(String(trainer.userId), input.password); // real backend: hash
  const user = updateUser(trainer.userId, { email: input.email });
  return dummyRespond(toVerifyStep({ ...trainer, email: user.email }), "Details saved");
}

/* ---------- step 2: resume ---------- */

function toResumeStep(row: DummyTrainer | undefined): ResumeStepData {
  return {
    resume: row?.resumeKey ? (resumeUploads.get(row.resumeKey) ?? null) : null,
    resumeText: row?.resumeText ?? null,
    linkedinUrl: row?.linkedinUrl ?? null,
  };
}

// POST /trainer-onboarding/resume-upload  (multipart `file`) -> UploadedResume.
// The real backend stores the file (object storage); the dummy keeps only its metadata.
export async function uploadResume(file: File) {
  currentTrainer();
  const extOk = RESUME_FILE_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));
  if (!extOk) throw dummyError(400, "Please upload a PDF, DOC, DOCX or TXT file", API_ERROR_CODE.VALIDATION_FAILED);
  if (file.size > RESUME_MAX_MB * 1024 * 1024) {
    throw dummyError(400, `That file is larger than ${RESUME_MAX_MB} MB`, API_ERROR_CODE.VALIDATION_FAILED);
  }
  const upload: UploadedResume = {
    key: `resumes/${crypto.randomUUID()}-${file.name}`,
    name: file.name,
    size: file.size,
    type: file.type,
  };
  return dummyRespond(resumeUploads.put(upload.key, upload), "Resume uploaded");
}

// GET /trainer-onboarding/steps/resume  (nothing saved yet -> all null)
export async function getResumeStep() {
  return dummyRespond(toResumeStep(trainers.get(String(currentTrainer().userId))));
}

// PUT /trainer-onboarding/steps/resume  - upsert. First save creates the trainers row
// (step -> 3); later saves only update the data. All null = skipped.
export async function saveResumeStep(input: SaveResumeStepDto) {
  const me = currentTrainer();
  if (input.resumeKey && !resumeUploads.get(input.resumeKey)) {
    throw dummyError(400, "Upload your resume again", API_ERROR_CODE.VALIDATION_FAILED);
  }
  const existing = trainers.get(String(me.userId));
  const saved = trainers.put(String(me.userId), {
    userId: me.userId,
    currentOnboardingStep: Math.max(existing?.currentOnboardingStep ?? RESUME_STEP, RESUME_STEP + 1),
    resumeKey: input.resumeKey,
    resumeText: input.resumeText,
    linkedinUrl: input.linkedinUrl,
  });
  return dummyRespond(toResumeStep(saved), "Saved");
}

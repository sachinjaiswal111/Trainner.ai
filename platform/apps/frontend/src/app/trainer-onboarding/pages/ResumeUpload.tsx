import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  API_ERROR_CODE,
  RESUME_FILE_EXTENSIONS,
  RESUME_MAX_MB,
  linkedinProfileUrlSchema,
  type ResumeDetails,
} from "@trainerr/types";
import { Button, IconFileText, IconLink, IconLoader, IconRefresh, Input, toast } from "@trainerr/ui";
import { useResumeStep, useUploadResume } from "@/api/trainer-onboarding/resume-step.queries";
import { getApiErrorCode, getApiErrorMessage } from "@/types/api.types";
import { FileDrop, FileRow } from "../components/ResumeFile";
import { FormField } from "../components/FormField";
import { OnboardingCard } from "../components/OnboardingCard";
import { BTN_SECONDARY, INPUT } from "../components/onboarding.styles";
import { PageTitle } from "../components/PageTitle";
import { PrivacyNote } from "../components/PrivacyNote";
import { SectionHeader } from "../components/SectionHeader";
import { StepFooter } from "../components/StepFooter";
import { nextOnboardingStepPath, previousOnboardingStepPath } from "../onboarding-steps";

const STEP = 2;
const TITLE = "Share what you already have";
const SUBTITLE = "Our AI reads it and fills in your profile. You'll review every detail before anything is shown to colleges.";
const FILE_TYPES_LABEL = "PDF, DOC or DOCX";

// Onboarding step 2 (REAL backend): resume file (required) + optional LinkedIn link.
// Choosing a file only keeps it on the page; "Continue" sends ONE request with the
// file + link (POST /trainer-onboarding/resume-upload), which saves the step.
// Coming back shows the saved resume (name = download link) and link (GET);
// without a new file and an unchanged link, Continue just moves on.
export default function ResumeUploadPage() {
  const { data, isPending, isError, refetch } = useResumeStep();

  if (isPending || isError) {
    return (
      <>
        <PageTitle title={TITLE} subtitle={SUBTITLE} />
        <OnboardingCard className="max-w-2xl">
          {isPending ? (
            <p className="flex items-center gap-2 text-sm text-ink-soft">
              <IconLoader className="size-4 animate-spin" /> Loading your details…
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-destructive">Couldn't load your saved details.</p>
              <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void refetch()}>
                <IconRefresh /> Try again
              </Button>
            </div>
          )}
        </OnboardingCard>
      </>
    );
  }

  // Mounted once the saved data is in, so the form starts from it.
  return <ResumeForm saved={data} />;
}

function validResumeFile(file: File): string | null {
  if (!RESUME_FILE_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext))) {
    return `Please upload a ${FILE_TYPES_LABEL} file.`;
  }
  if (file.size > RESUME_MAX_MB * 1024 * 1024) return `That file is larger than ${RESUME_MAX_MB} MB.`;
  return null;
}

function ResumeForm({ saved }: { saved: ResumeDetails }) {
  const navigate = useNavigate();
  const upload = useUploadResume();

  // A newly chosen file (not sent yet) - wins over the saved one.
  const [file, setFile] = useState<File | null>(null);
  // false once the trainer chose to replace the saved resume.
  const [showSaved, setShowSaved] = useState(!!saved.resume);
  const [fileError, setFileError] = useState<string>();
  const [linkedin, setLinkedin] = useState(saved.linkedinUrl ?? "");

  const savedResume = showSaved ? saved.resume : null;
  const linkedinUrl = linkedin.trim();
  const linkedinError = linkedinUrl ? linkedinProfileUrlSchema.safeParse(linkedinUrl).error?.issues[0]?.message : undefined;
  const linkedinChanged = linkedinUrl !== (saved.linkedinUrl ?? "");
  // The backend needs a file to save anything: a changed link alone can't be
  // saved, so the saved resume has to be chosen again (user decision 2a).
  const needsFileForLinkedin = !file && !!savedResume && linkedinChanged;
  const canContinue = (!!file || (!!savedResume && !linkedinChanged)) && !linkedinError;

  const onFile = (picked: File) => {
    const error = validResumeFile(picked);
    setFileError(error ?? undefined);
    if (!error) setFile(picked);
  };

  const goNext = () => {
    const next = nextOnboardingStepPath(STEP);
    if (next) navigate(next);
  };

  const onContinue = async () => {
    // Nothing new: the step is already saved.
    if (!file) return goNext();
    try {
      await upload.mutateAsync({ file, linkedinUrl: linkedinUrl || null });
      toast.success("Resume saved");
      goNext();
    } catch (e) {
      const message = getApiErrorMessage(e, "Could not save your resume - please try again.");
      // File problems (type, content, size) belong next to the file.
      if (getApiErrorCode(e) === API_ERROR_CODE.VALIDATION_FAILED) setFileError(message);
      else toast.error(message);
    }
  };

  const back = previousOnboardingStepPath(STEP);

  return (
    <>
      <PageTitle title={TITLE} subtitle={SUBTITLE} />
      <div className="max-w-2xl space-y-4">
        <OnboardingCard>
          <SectionHeader
            icon={IconFileText}
            title="Your resume"
            subtitle="The fastest way - most trainers only need to confirm what we find."
          />
          {file ? (
            <FileRow
              name={file.name}
              size={file.size}
              status={upload.isPending ? "Uploading…" : "Ready to upload"}
              busy={upload.isPending}
              onRemove={
                upload.isPending
                  ? undefined
                  : () => {
                      setFile(null);
                      setFileError(undefined);
                    }
              }
            />
          ) : savedResume ? (
            <FileRow
              name={savedResume.name}
              size={savedResume.size}
              status="Saved · click the name to download"
              href={savedResume.downloadUrl}
              removeLabel="Replace"
              onRemove={() => {
                setShowSaved(false);
                setFileError(undefined);
              }}
            />
          ) : (
            <FileDrop
              accept={RESUME_FILE_EXTENSIONS.join(",")}
              hint={`${FILE_TYPES_LABEL} · up to ${RESUME_MAX_MB} MB`}
              invalid={!!fileError}
              onFile={onFile}
            />
          )}
          {fileError && (
            <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {fileError}
            </p>
          )}
        </OnboardingCard>

        <OnboardingCard>
          <SectionHeader
            icon={IconLink}
            title="LinkedIn profile"
            badge={
              <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                Optional
              </span>
            }
            subtitle="Helps us fill in work history your resume may not have."
          />
          <FormField
            htmlFor="linkedin"
            label="LinkedIn profile link"
            error={linkedinError}
            help={needsFileForLinkedin ? "To save a new link, choose your resume file again (Replace above)." : undefined}
            className="[&>label]:sr-only"
          >
            <Input
              id="linkedin"
              type="url"
              inputMode="url"
              autoComplete="url"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              placeholder="https://www.linkedin.com/in/your-name"
              aria-invalid={!!linkedinError}
              className={INPUT}
            />
          </FormField>
        </OnboardingCard>

        <PrivacyNote>
          Your resume stays private. It's used to draft your profile and by our verification team - colleges never see
          the file.
        </PrivacyNote>
      </div>

      <StepFooter
        onBack={back ? () => navigate(back) : undefined}
        nextLabel="Continue"
        onNext={onContinue}
        disabled={!canContinue}
        loading={upload.isPending}
      />
    </>
  );
}

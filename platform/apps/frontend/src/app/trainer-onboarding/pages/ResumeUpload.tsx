import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RESUME_FILE_EXTENSIONS,
  RESUME_MAX_MB,
  RESUME_TEXT_MIN_LENGTH,
  linkedinProfileUrlSchema,
  type ResumeStepData,
  type SaveResumeStepDto,
  type UploadedResume,
} from "@trainerr/types";
import { Button, IconFileText, IconLink, IconLoader, IconRefresh, Input, cn, toast } from "@trainerr/ui";
import { useResumeStep, useSaveResumeStep, useUploadResume } from "@/api/trainer-onboarding/resume-step.queries";
import { getApiErrorMessage } from "@/types/api.types";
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

// Onboarding step 2: resume file and/or pasted text and/or LinkedIn link.
// Loads this step's saved data (GET), so coming back shows what was given; saving
// is one upsert (PUT) - the backend creates the trainer on the first save.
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

const isEmpty = (s: ResumeStepData) => !s.resume && !s.resumeText && !s.linkedinUrl;

function validResumeFile(file: File): string | null {
  if (!RESUME_FILE_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext))) {
    return "Please upload a PDF, DOC, DOCX or TXT file.";
  }
  if (file.size > RESUME_MAX_MB * 1024 * 1024) return `That file is larger than ${RESUME_MAX_MB} MB.`;
  return null;
}

function ResumeForm({ saved }: { saved: ResumeStepData }) {
  const navigate = useNavigate();
  const upload = useUploadResume();
  const save = useSaveResumeStep();

  const [resume, setResume] = useState<UploadedResume | null>(saved.resume);
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [paste, setPaste] = useState(!saved.resume && !!saved.resumeText);
  const [text, setText] = useState(saved.resumeText ?? "");
  const [linkedin, setLinkedin] = useState(saved.linkedinUrl ?? "");

  const pastedText = !resume && paste ? text.trim() : "";
  const textTooShort = pastedText.length > 0 && pastedText.length < RESUME_TEXT_MIN_LENGTH;
  const linkedinUrl = linkedin.trim();
  const linkedinError = linkedinUrl ? linkedinProfileUrlSchema.safeParse(linkedinUrl).error?.issues[0]?.message : undefined;
  const hasSource = !!resume || pastedText.length >= RESUME_TEXT_MIN_LENGTH || (!!linkedinUrl && !linkedinError);
  const canBuild = hasSource && !textTooShort && !linkedinError && !uploadingName;

  const onFile = async (file: File) => {
    const error = validResumeFile(file);
    setFileError(error ?? undefined);
    if (error) return;
    setUploadingName(file.name);
    try {
      setResume(await upload.mutateAsync(file));
      setPaste(false);
    } catch (e) {
      setFileError(getApiErrorMessage(e, "Upload failed - please try again."));
    } finally {
      setUploadingName(null);
    }
  };

  const submit = async (input: SaveResumeStepDto) => {
    try {
      await save.mutateAsync(input);
      const next = nextOnboardingStepPath(STEP);
      if (next) navigate(next);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save your details"));
    }
  };

  const onBuild = () =>
    submit({
      resumeKey: resume?.key ?? null,
      resumeText: pastedText || null,
      linkedinUrl: linkedinUrl || null,
    });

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
          {uploadingName ? (
            <FileRow name={uploadingName} status="Uploading…" busy />
          ) : resume ? (
            <FileRow
              name={resume.name}
              size={resume.size}
              status="Ready to read"
              onRemove={() => {
                setResume(null);
                setFileError(undefined);
              }}
            />
          ) : paste ? (
            <FormField
              htmlFor="resume-text"
              label="Paste your resume text"
              help={
                textTooShort
                  ? `Add a bit more - at least ${RESUME_TEXT_MIN_LENGTH} characters.`
                  : "Plain text is fine - we'll pick out roles, education and skills."
              }
            >
              <textarea
                id="resume-text"
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={"Your Name\nFull Stack Developer | Java · Spring Boot\nSoftware Engineer at XYZ Technologies (Jul 2022 - Present)\n…"}
                className={cn(INPUT, "h-auto min-h-40 w-full resize-y border py-2.5 outline-none focus-visible:ring-[3px]")}
              />
            </FormField>
          ) : (
            <FileDrop
              accept={RESUME_FILE_EXTENSIONS.join(",")}
              hint={`PDF, DOC, DOCX or TXT · up to ${RESUME_MAX_MB} MB`}
              invalid={!!fileError}
              onFile={onFile}
            />
          )}
          {!resume && !uploadingName && (
            <button
              type="button"
              onClick={() => {
                setPaste(!paste);
                setFileError(undefined);
              }}
              className="mt-3 text-xs font-semibold text-brand hover:underline"
            >
              {paste ? "Upload a file instead" : "No file handy? Paste the text instead"}
            </button>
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
          <FormField htmlFor="linkedin" label="LinkedIn profile link" error={linkedinError} className="[&>label]:sr-only">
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
        nextLabel="Build my profile"
        onNext={onBuild}
        disabled={!canBuild}
        loading={save.isPending}
        note={
          // Only before anything is saved: skipping later would wipe what they gave.
          isEmpty(saved) && (
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => submit({ resumeKey: null, resumeText: null, linkedinUrl: null })}
              className="text-xs text-ink-soft underline hover:text-brand disabled:opacity-50"
            >
              Skip - I'll fill everything in myself
            </button>
          )
        }
      />
    </>
  );
}

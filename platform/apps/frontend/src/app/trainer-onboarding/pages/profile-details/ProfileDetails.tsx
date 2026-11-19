import { useState, type ReactNode } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { API_ERROR_CODE, type OnboardingIncompleteItem } from "@trainerr/types";
import { Button, IconAlert, IconLoader, IconRefresh, cn, toast } from "@trainerr/ui";
import { useBasicInfo } from "@/api/trainer-onboarding/basic-info.queries";
import { useEducations } from "@/api/trainer-onboarding/education.queries";
import { useCompleteProfileDetails } from "@/api/trainer-onboarding/profile-details-complete.queries";
import { useWorkExperiences } from "@/api/trainer-onboarding/work-experience.queries";
import { getApiErrorCode, getApiErrorMessage, type ApiErrorBody } from "@/types/api.types";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_SECONDARY } from "../../components/onboarding.styles";
import { PageTitle } from "../../components/PageTitle";
import { StepFooter } from "../../components/StepFooter";
import { nextOnboardingStepPath, previousOnboardingStepPath } from "../../onboarding-steps";
import { AchievementSection } from "./achievement/AchievementSection";
import { BasicInfoSection } from "./BasicInfoSection";
import { CertificationSection } from "./certification/CertificationSection";
import { CompensationSection } from "./compensation/CompensationSection";
import { EducationSection } from "./education/EducationSection";
import { TrainingExperienceSection } from "./training-experience/TrainingExperienceSection";
import { WorkExperienceSection } from "./work-experience/WorkExperienceSection";

const STEP = 3;
const TITLE = "Your profile details";
const SUBTITLE = "Check what we filled in from your resume and complete the rest.";

const sectionId = (section: OnboardingIncompleteItem["section"]) => `profile-section-${section}`;

// A required section's anchor (the error list scrolls to it) + a red ring while it is missing.
function RequiredSection({ section, missing, children }: { section: OnboardingIncompleteItem["section"]; missing: boolean; children: ReactNode }) {
  return (
    <div
      id={sectionId(section)}
      className={cn("scroll-mt-24 rounded-2xl transition", missing && "ring-2 ring-destructive/60 ring-offset-2 ring-offset-surface")}
    >
      {children}
    </div>
  );
}

// Onboarding step 3. Each section loads + saves its OWN data (own query, own Save), so the page
// only composes them. Back = just go to step 2. Continue = local check for unsaved edits, then
// POST /complete: the SERVER checks the required sections (basic information, work experience,
// education), moves the trainer to step 4 and re-issues the session; if something is missing it
// lists every missing section, which is shown here (and ringed in red until it is filled).
export default function ProfileDetailsPage() {
  const navigate = useNavigate();
  const basicInfo = useBasicInfo();
  const workExperiences = useWorkExperiences();
  const educations = useEducations();
  const complete = useCompleteProfileDetails();
  const [basicInfoDirty, setBasicInfoDirty] = useState(false);
  const [workFormOpen, setWorkFormOpen] = useState(false);
  const [trainingDirty, setTrainingDirty] = useState(false);
  const [educationFormOpen, setEducationFormOpen] = useState(false);
  const [certificationFormOpen, setCertificationFormOpen] = useState(false);
  const [achievementFormOpen, setAchievementFormOpen] = useState(false);
  const [feeDirty, setFeeDirty] = useState(false);
  // The server's last "missing" answer.
  const [missing, setMissing] = useState<OnboardingIncompleteItem[]>([]);

  const back = previousOnboardingStepPath(STEP);

  // A reported section stops showing as soon as the trainer has fixed it on this page.
  const b = basicInfo.data;
  const fixedNow: Partial<Record<OnboardingIncompleteItem["section"], boolean>> = {
    resume: false,
    "basic-information": !!(b?.firstName && b.lastName && b.city && b.headline),
    "work-experience": !!workExperiences.data?.length,
    education: !!educations.data?.length,
  };
  const stillMissing = missing.filter((m) => !fixedNow[m.section]);
  const isMissing = (section: OnboardingIncompleteItem["section"]) => stillMissing.some((m) => m.section === section);

  const goTo = (section: OnboardingIncompleteItem["section"]) => {
    if (section === "resume" && back) return navigate(back);
    document.getElementById(sectionId(section))?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onContinue = async () => {
    // Unsaved edits live only in this page - the server can't see them.
    if (basicInfoDirty) return toast.error("Save your basic information first.");
    if (workFormOpen) return toast.error("Add or cancel the work experience you're editing first.");
    if (trainingDirty) return toast.error("Save or cancel your training experience changes first.");
    if (educationFormOpen) return toast.error("Add or cancel the education you're editing first.");
    if (certificationFormOpen) return toast.error("Add or cancel the certification you're editing first.");
    if (achievementFormOpen) return toast.error("Add or cancel the achievement you're editing first.");
    if (feeDirty) return toast.error("Save your fee first.");

    try {
      await complete.mutateAsync();
      setMissing([]);
      toast.success("Profile details saved");
      const next = nextOnboardingStepPath(STEP);
      if (next) navigate(next);
    } catch (e) {
      if (getApiErrorCode(e) === API_ERROR_CODE.ONBOARDING_INCOMPLETE && isAxiosError<ApiErrorBody>(e)) {
        const items = (e.response?.data.errors ?? []) as OnboardingIncompleteItem[];
        setMissing(items);
        toast.error("Complete the highlighted sections first.");
        if (items[0]) goTo(items[0].section);
      } else {
        toast.error(getApiErrorMessage(e, "Could not continue - please try again."));
      }
    }
  };

  return (
    <>
      <PageTitle title={TITLE} subtitle={SUBTITLE} />
      <div className="space-y-4">
        <RequiredSection section="basic-information" missing={isMissing("basic-information")}>
          {basicInfo.isPending ? (
            <OnboardingCard>
              <p className="flex items-center gap-2 text-sm text-ink-soft">
                <IconLoader className="size-4 animate-spin" /> Loading your details…
              </p>
            </OnboardingCard>
          ) : basicInfo.isError ? (
            <OnboardingCard>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-destructive">Couldn't load your saved details.</p>
                <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void basicInfo.refetch()}>
                  <IconRefresh /> Try again
                </Button>
              </div>
            </OnboardingCard>
          ) : (
            // Mounted once the saved data is in, so the form starts from it.
            <BasicInfoSection saved={basicInfo.data} onDirtyChange={setBasicInfoDirty} />
          )}
        </RequiredSection>

        <RequiredSection section="work-experience" missing={isMissing("work-experience")}>
          <WorkExperienceSection onDirtyChange={setWorkFormOpen} />
        </RequiredSection>
        <TrainingExperienceSection onDirtyChange={setTrainingDirty} />
        <RequiredSection section="education" missing={isMissing("education")}>
          <EducationSection onDirtyChange={setEducationFormOpen} />
        </RequiredSection>
        <CertificationSection onDirtyChange={setCertificationFormOpen} />
        <AchievementSection onDirtyChange={setAchievementFormOpen} />
        <CompensationSection onDirtyChange={setFeeDirty} />
      </div>

      {stillMissing.length > 0 && (
        <div role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <IconAlert className="size-4 shrink-0" /> Before you continue:
          </p>
          <ul className="mt-2 space-y-1 pl-6">
            {stillMissing.map((m) => (
              <li key={m.section} className="list-disc text-sm text-ink">
                <button type="button" className="text-left hover:text-brand hover:underline" onClick={() => goTo(m.section)}>
                  {m.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <StepFooter
        onBack={back ? () => navigate(back) : undefined}
        nextLabel="Continue"
        onNext={() => void onContinue()}
        loading={complete.isPending}
      />
    </>
  );
}

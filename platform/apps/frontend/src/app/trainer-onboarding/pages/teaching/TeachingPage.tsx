import { useState, type ReactNode } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { API_ERROR_CODE, type OnboardingIncompleteItem, type TeachingProfile } from "@trainerr/types";
import { Button, IconAlert, IconGraduationCap, IconLanguages, IconLoader, IconPresentation, IconRefresh, cn, toast } from "@trainerr/ui";
import {
  useCompleteTeaching,
  useSaveTeachingLanguages,
  useSaveTeachingStreams,
  useSaveTeachingTrainingKinds,
  useTeachingProfile,
} from "@/api/trainer-onboarding/trainer-teaching.queries";
import { getApiErrorCode, getApiErrorMessage, type ApiErrorBody } from "@/types/api.types";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_SECONDARY } from "../../components/onboarding.styles";
import { PageTitle } from "../../components/PageTitle";
import { StepFooter } from "../../components/StepFooter";
import { nextOnboardingStepPath, previousOnboardingStepPath } from "../../onboarding-steps";
import { AudiencesSection } from "./AudiencesSection";
import { LookupListSection } from "./LookupListSection";
import { SignatureSection } from "./SignatureSection";
import { TeachingSkillsSection } from "./TeachingSkillsSection";

const STEP = 4;
const TITLE = "Your teaching profile";
const SUBTITLE = "This is what colleges search by: what you teach, who you teach and in which languages.";

// Sections the server checks on "Continue" (TEACHING_REQUIRED_SECTIONS in @trainerr/types).
const sectionId = (section: string) => `teaching-section-${section}`;

type SectionKey = "skills" | "audiences" | "languages" | "trainingKinds" | "streams" | "signature";
type Dirty = Record<SectionKey, boolean>;
const NOTHING_DIRTY: Dirty = { skills: false, audiences: false, languages: false, trainingKinds: false, streams: false, signature: false };

// A required section's anchor (the error list scrolls to it) + a red ring while it is missing.
function RequiredSection({ section, missing, children }: { section: string; missing: boolean; children: ReactNode }) {
  return (
    <div
      id={sectionId(section)}
      className={cn("scroll-mt-24 rounded-2xl transition", missing && "ring-2 ring-destructive/60 ring-offset-2 ring-offset-surface")}
    >
      {children}
    </div>
  );
}

// Onboarding step 4 "Teaching". Each section loads from the one profile query and saves on its own.
// Continue = local check for unsaved edits, then POST /complete: the SERVER checks the required
// sections (one skill and one audience) and moves the trainer to step 5. Missing sections are listed.
export default function TeachingPage() {
  const navigate = useNavigate();
  const profile = useTeachingProfile();
  const complete = useCompleteTeaching();
  const saveLanguages = useSaveTeachingLanguages();
  const saveKinds = useSaveTeachingTrainingKinds();
  const saveStreams = useSaveTeachingStreams();
  const [dirty, setDirty] = useState<Dirty>(NOTHING_DIRTY);
  // The server's last "missing" answer.
  const [missing, setMissing] = useState<OnboardingIncompleteItem[]>([]);

  const back = previousOnboardingStepPath(STEP);
  const anyDirty = Object.values(dirty).some(Boolean);
  const dirtyFor = (key: SectionKey) => (value: boolean) => setDirty((d) => (d[key] === value ? d : { ...d, [key]: value }));

  const goTo = (section: string) => {
    if (section === "resume" && back) return navigate(back);
    document.getElementById(sectionId(section))?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onContinue = async () => {
    if (anyDirty) return toast.error("Save your changes in each section first.");
    try {
      await complete.mutateAsync();
      setMissing([]);
      toast.success("Teaching profile saved");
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

  if (profile.isPending) {
    return (
      <OnboardingCard>
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          <IconLoader className="size-4 animate-spin" /> Loading your teaching profile…
        </p>
      </OnboardingCard>
    );
  }
  if (profile.isError) {
    return (
      <OnboardingCard>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">Couldn't load your teaching profile.</p>
          <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void profile.refetch()}>
            <IconRefresh /> Try again
          </Button>
        </div>
      </OnboardingCard>
    );
  }

  const data: TeachingProfile = profile.data;
  // A reported section stops showing as soon as the trainer has fixed it on this page.
  const fixedNow: Record<string, boolean> = { "teaching-skills": data.skills.length > 0, audiences: data.audienceTypes.length > 0 };
  const stillMissing = missing.filter((m) => !fixedNow[m.section]);
  const isMissing = (section: string) => stillMissing.some((m) => m.section === section);

  return (
    <>
      <PageTitle title={TITLE} subtitle={SUBTITLE} />
      <div className="space-y-4">
        <RequiredSection section="teaching-skills" missing={isMissing("teaching-skills")}>
          <TeachingSkillsSection saved={data.skills} onDirtyChange={dirtyFor("skills")} />
        </RequiredSection>

        <RequiredSection section="audiences" missing={isMissing("audiences")}>
          <AudiencesSection saved={data.audienceTypes} onDirtyChange={dirtyFor("audiences")} />
        </RequiredSection>

        <LookupListSection
          kind="languages"
          id="teaching-language-search"
          title="Languages you teach in"
          subtitle="Colleges often filter by language — e.g. Hindi or Hinglish batches."
          placeholder="Add another language…"
          icon={IconLanguages}
          saved={data.languages}
          onSave={(languages) => saveLanguages.mutateAsync({ languages }).then((res) => res)}
          onDirtyChange={dirtyFor("languages")}
        />

        <LookupListSection
          kind="training-kinds"
          id="teaching-kind-search"
          title="Kind of trainings you run"
          subtitle="E.g. Placement prep, Technical workshops, Soft skills & communication, FDP."
          placeholder="Search or add a kind of training…"
          icon={IconPresentation}
          saved={data.trainingKinds}
          onSave={(trainingKinds) => saveKinds.mutateAsync({ trainingKinds })}
          onDirtyChange={dirtyFor("trainingKinds")}
          optional
        />

        <LookupListSection
          kind="streams"
          id="teaching-stream-search"
          title="Streams"
          subtitle="The academic or career streams your batches are for."
          placeholder="Search or add a stream…"
          icon={IconGraduationCap}
          saved={data.streams}
          onSave={(streams) => saveStreams.mutateAsync({ streams })}
          onDirtyChange={dirtyFor("streams")}
          optional
        />

        <SignatureSection saved={data.signatureSpecialization} onDirtyChange={dirtyFor("signature")} />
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

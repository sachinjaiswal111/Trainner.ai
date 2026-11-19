import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import {
  API_ERROR_CODE,
  normalizeLookupName,
  TEACHING_PROFICIENCY_MAX,
  TEACHING_PROFICIENCY_MIN,
  type TeachingSkill,
  type TeachingSkillInUse,
  type TeachingUsageSection,
} from "@trainerr/types";
import { Button, IconAlert, IconListChecks, IconLoader, IconTrash, cn, toast } from "@trainerr/ui";
import { useSaveTeachingSkills } from "@/api/trainer-onboarding/trainer-teaching.queries";
import { getApiErrorCode, getApiErrorMessage, type ApiErrorBody } from "@/types/api.types";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_PRIMARY } from "../../components/onboarding.styles";
import { LookupCombobox } from "../../components/LookupCombobox";
import { SectionHeader } from "../../components/SectionHeader";
import { SKILL_SECTION_LABEL, type SkillRow, rowsFromSaved, sameRows } from "./teaching.form";

interface TeachingSkillsSectionProps {
  saved: TeachingSkill[];
  onDirtyChange: (dirty: boolean) => void;
}

const LEVELS = Array.from({ length: TEACHING_PROFICIENCY_MAX - TEACHING_PROFICIENCY_MIN + 1 }, (_, i) => TEACHING_PROFICIENCY_MIN + i);

// "Skills you can teach" - the trainer's skill list with confidence 1..5 (one list, replaced on Save).
// Removing a skill that an entry still uses is refused by the server (409): the warning lists where.
export function TeachingSkillsSection({ saved, onDirtyChange }: TeachingSkillsSectionProps) {
  const save = useSaveTeachingSkills();
  const [rows, setRows] = useState<SkillRow[]>(() => rowsFromSaved(saved));
  const [text, setText] = useState("");
  const [inUse, setInUse] = useState<TeachingSkillInUse[]>([]);

  const dirty = !sameRows(rows, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const unrated = rows.filter((r) => r.proficiencyLevel === null).length;

  const addSkill = (name: string) => {
    const key = normalizeLookupName(name);
    if (rows.some((r) => normalizeLookupName(r.name) === key)) return;
    setRows((list) => [...list, { name, proficiencyLevel: null }]);
    setInUse([]);
  };

  const rate = (name: string, level: number) =>
    setRows((list) => list.map((r) => (r.name === name ? { ...r, proficiencyLevel: level } : r)));

  const remove = (name: string) => setRows((list) => list.filter((r) => r.name !== name));

  const onSave = async () => {
    try {
      const data = await save.mutateAsync({
        skills: rows.map((r) => ({ skillName: r.name, proficiencyLevel: r.proficiencyLevel! })),
      });
      setRows(rowsFromSaved(data));
      setInUse([]);
      toast.success("Skills saved");
    } catch (e) {
      if (getApiErrorCode(e) === API_ERROR_CODE.TEACHING_SKILL_IN_USE && isAxiosError<ApiErrorBody>(e)) {
        // Nothing was removed: show where the skill is used, and put the saved list back.
        setInUse((e.response?.data.errors ?? []) as TeachingSkillInUse[]);
        setRows(rowsFromSaved(saved));
        return;
      }
      toast.error(getApiErrorMessage(e, "Could not save your skills - please try again."));
    }
  };

  return (
    <OnboardingCard>
      <SectionHeader
        icon={IconListChecks}
        title="Skills you can teach"
        subtitle="Add at least one skill you'd be happy to teach a batch, and how confident you are in each."
        badge={
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            Needed to submit
          </span>
        }
      />

      <LookupCombobox
        id="teaching-skill-search"
        kind="skills"
        value={text}
        onChange={setText}
        onSelect={(name) => {
          addSkill(name);
          setText("");
        }}
        placeholder="Search skills — e.g. Java, DSA, Communication"
        disabled={save.isPending}
      />

      {rows.length > 0 && (
        <ul className="mt-4 divide-y divide-outline/30 rounded-xl border border-outline/40">
          {rows.map((row) => (
            <li key={row.name} className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-medium text-ink">{row.name}</span>
              <div className="flex flex-wrap items-center gap-2">
                <div role="radiogroup" aria-label={`How confident are you teaching ${row.name}?`} className="flex gap-1.5">
                  {LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={row.proficiencyLevel === level}
                      disabled={save.isPending}
                      onClick={() => rate(row.name, level)}
                      className={cn(
                        "size-9 rounded-lg border text-sm font-semibold transition focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none",
                        row.proficiencyLevel === level
                          ? "border-brand bg-brand text-white"
                          : "border-outline/60 bg-white text-ink hover:border-brand/60",
                      )}
                    >
                      {level}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${row.name}`}
                  disabled={save.isPending}
                  onClick={() => remove(row.name)}
                  className="rounded-lg p-2 text-ink-soft hover:bg-surface-low hover:text-destructive"
                >
                  <IconTrash className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-xs text-ink-soft">
        {unrated > 0
          ? `Set your confidence for ${unrated} ${unrated === 1 ? "skill" : "skills"} — we never guess this for you.`
          : `How confident are you teaching this? (${TEACHING_PROFICIENCY_MIN} = basics, ${TEACHING_PROFICIENCY_MAX} = expert)`}
      </p>

      {inUse.length > 0 && (
        <div role="alert" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
            <IconAlert className="size-4 shrink-0" /> This skill is still used in your entries — remove it there first:
          </p>
          <ul className="mt-2 space-y-1 pl-6">
            {inUse.map((item) => (
              <li key={item.skillName} className="list-disc text-sm text-ink">
                <span className="font-medium">{item.skillName}</span>
                <ul className="mt-0.5 space-y-0.5 pl-4">
                  {item.usedIn.map((u, i) => (
                    <li key={`${u.section}-${i}`} className="list-[circle] text-ink-soft">
                      {SKILL_SECTION_LABEL[u.section as TeachingUsageSection]}: {u.title}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          className={cn(BTN_PRIMARY, "h-10")}
          disabled={!dirty || save.isPending || unrated > 0}
          onClick={() => void onSave()}
        >
          {save.isPending && <IconLoader className="animate-spin" />}
          Save skills
        </Button>
      </div>
    </OnboardingCard>
  );
}

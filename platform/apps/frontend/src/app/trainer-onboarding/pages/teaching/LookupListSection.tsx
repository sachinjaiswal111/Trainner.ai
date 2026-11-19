import { useEffect, useState, type ComponentType } from "react";
import { normalizeLookupName, type LookupChoice, type LookupKind, type LookupOption } from "@trainerr/types";
import { Button, IconLoader, IconClose, cn, toast } from "@trainerr/ui";
import { getApiErrorMessage } from "@/types/api.types";
import { LookupCombobox } from "../../components/LookupCombobox";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_PRIMARY } from "../../components/onboarding.styles";
import { SectionHeader } from "../../components/SectionHeader";

interface LookupListSectionProps {
  // Which list the picker searches (languages, training-kinds, streams).
  kind: LookupKind;
  id: string;
  title: string;
  subtitle: string;
  placeholder: string;
  icon: ComponentType<{ className?: string }>;
  saved: LookupOption[];
  // Saves the whole list (replace). Resolves to the server's answer.
  onSave: (choices: LookupChoice[]) => Promise<LookupOption[]>;
  onDirtyChange: (dirty: boolean) => void;
  optional?: boolean;
}

const collapse = (s: string) => s.trim().replace(/\s+/g, " ");

// A list of names the trainer picks (chips), used for languages, kinds of training and streams.
// Picks and typed names are sent as names: the API reuses the row with the same normalized name
// (approved or pending) or adds a PENDING one, so a suggestion and a typed name end on one row.
export function LookupListSection({ kind, id, title, subtitle, placeholder, icon, saved, onSave, onDirtyChange, optional }: LookupListSectionProps) {
  const [names, setNames] = useState<string[]>(() => saved.map((o) => o.name));
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const savedNames = saved.map((o) => o.name);
  const dirty = names.length !== savedNames.length || names.some((n) => !savedNames.includes(n));
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const add = (name: string) => {
    const clean = collapse(name);
    if (!clean) return;
    const key = normalizeLookupName(clean);
    if (names.some((n) => normalizeLookupName(n) === key)) return;
    setNames((list) => [...list, clean]);
  };

  const onSaveClick = async () => {
    setSaving(true);
    try {
      const data = await onSave(names.map((newName) => ({ newName })));
      setNames(data.map((o) => o.name));
      toast.success(`${title} saved`);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <OnboardingCard>
      <SectionHeader
        icon={icon}
        title={title}
        subtitle={subtitle}
        badge={optional ? <span className="rounded-full bg-surface-low px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Optional</span> : undefined}
      />

      <LookupCombobox
        id={id}
        kind={kind}
        value={text}
        onChange={setText}
        onSelect={(name) => {
          add(name);
          setText("");
        }}
        placeholder={placeholder}
        disabled={saving}
      />

      {names.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {names.map((name) => (
            <li key={normalizeLookupName(name)} className="inline-flex items-center gap-1 rounded-full bg-brand/10 py-1 pr-1 pl-3 text-sm font-medium text-brand">
              {name}
              <button
                type="button"
                aria-label={`Remove ${name}`}
                disabled={saving}
                onClick={() => setNames((list) => list.filter((n) => n !== name))}
                className="rounded-full p-1 hover:bg-brand/15"
              >
                <IconClose className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex justify-end">
        <Button type="button" className={cn(BTN_PRIMARY, "h-10")} disabled={!dirty || saving} onClick={() => void onSaveClick()}>
          {saving && <IconLoader className="animate-spin" />}
          Save {title.toLowerCase()}
        </Button>
      </div>
    </OnboardingCard>
  );
}

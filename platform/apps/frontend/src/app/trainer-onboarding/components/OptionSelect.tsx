import { IconChevronDown, cn } from "@trainerr/ui";
import { INPUT } from "./onboarding.styles";

export interface Option<V extends number | string = number> {
  id: V;
  name: string;
}

interface OptionSelectProps<V extends number | string, T extends Option<V>> {
  id: string;
  value: T | null;
  options: readonly T[];
  // Shown while nothing is chosen.
  placeholder: string;
  loading?: boolean;
  error?: boolean;
  onChange: (option: T | null) => void;
  onBlur?: () => void;
  invalid?: boolean;
  disabled?: boolean;
}

// Native <select> over { id, name } options (short fixed lists - the platform picker is
// best on phones). Loading / load failure show in the placeholder and disable it.
export function OptionSelect<V extends number | string, T extends Option<V>>({
  id,
  value,
  options,
  placeholder,
  loading,
  error,
  onChange,
  onBlur,
  invalid,
  disabled,
}: OptionSelectProps<V, T>) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value === null ? "" : String(value.id)}
        onChange={(e) => onChange(options.find((o) => String(o.id) === e.target.value) ?? null)}
        onBlur={onBlur}
        aria-invalid={invalid}
        disabled={disabled || loading || error}
        className={cn(
          INPUT,
          "w-full appearance-none border pr-10 outline-none focus-visible:ring-[3px] aria-invalid:border-destructive disabled:opacity-60",
          !value && "text-ink-soft/80",
        )}
      >
        <option value="" disabled>
          {loading ? "Loading…" : error ? "Couldn't load - reload the page" : placeholder}
        </option>
        {options.map((o) => (
          <option key={o.id} value={String(o.id)} className="text-ink">
            {o.name}
          </option>
        ))}
      </select>
      <IconChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-soft" />
    </div>
  );
}

import { useId, useState } from "react";
import { normalizeCityName, type CityOption } from "@trainerr/types";
import { IconLoader, IconMapPin, IconPlus, Input, cn } from "@trainerr/ui";
import { useCities } from "@/api/trainer-onboarding/location.queries";
import type { CityChoice } from "../onboarding.schemas";
import { INPUT } from "./onboarding.styles";

interface CityComboboxProps {
  id: string;
  // Cities of this state only; null = disabled until a state is picked.
  stateId: number | null;
  value: CityChoice | null;
  onChange: (city: CityChoice | null) => void;
  onBlur?: () => void;
  invalid?: boolean;
  disabled?: boolean;
}

type Item = { kind: "listed"; city: CityOption } | { kind: "new"; name: string };

const label = (c: CityChoice) => (c.kind === "listed" ? c.city.name : c.name);

// City picker for one state. The state's FULL list is loaded once (GET .../states/:stateId/cities)
// and filtered here while typing. Not listed -> the last row offers to add the typed name (the API
// then adds it, or reuses an existing city with that name). Editing the text after choosing clears
// the value until something is chosen again. On a form reset / state change the parent remounts
// this (key), so the text starts from `value`.
export function CityCombobox({ id, stateId, value, onChange, onBlur, invalid, disabled }: CityComboboxProps) {
  const listId = useId();
  const [text, setText] = useState(value ? label(value) : "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const noState = stateId === null;
  const { data: cities = [], isPending } = useCities(stateId);

  const typed = normalizeCityName(text);
  const matches = typed ? cities.filter((c) => normalizeCityName(c.name).includes(typed)) : cities;
  // Offer "Add" only when the typed name isn't already a listed city.
  const canAdd = typed.length > 0 && !cities.some((c) => normalizeCityName(c.name) === typed);
  const items: Item[] = [
    ...matches.map((city) => ({ kind: "listed" as const, city })),
    ...(canAdd ? [{ kind: "new" as const, name: text.trim().replace(/\s+/g, " ") }] : []),
  ];
  const showList = open && !noState && !value;
  const itemId = (item: Item) => `${listId}-${item.kind === "listed" ? item.city.id : "new"}`;

  const choose = (item: Item) => {
    onChange(item);
    setText(label(item));
    setOpen(false);
  };

  return (
    <div className="relative">
      <IconMapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
      <Input
        id={id}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && items[active] ? itemId(items[active]) : undefined}
        aria-invalid={invalid}
        autoComplete="off"
        disabled={disabled || noState}
        value={text}
        placeholder={noState ? "Select your state first" : "Search your city"}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
          if (value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          onBlur?.();
        }}
        onKeyDown={(e) => {
          if (!showList || items.length === 0) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i - 1 + items.length) % items.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            const item = items[active] ?? items[0];
            if (item) choose(item);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={cn(INPUT, "pl-10")}
      />
      {!noState && isPending && (
        <IconLoader className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-ink-soft" />
      )}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-outline/50 bg-white py-1 shadow-premium"
        >
          {items.length === 0 ? (
            <li className="px-3.5 py-2 text-sm text-ink-soft">{isPending ? "Loading cities…" : "Type your city's name"}</li>
          ) : (
            items.map((item, i) => (
              <li
                key={itemId(item)}
                id={itemId(item)}
                role="option"
                aria-selected={i === active}
                // mousedown (not click) fires before the input's blur closes the list
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(item);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "cursor-pointer px-3.5 py-2 text-sm text-ink",
                  item.kind === "new" && "flex items-center gap-2 border-t border-outline/30 font-medium text-brand",
                  i === active && "bg-surface-low",
                )}
              >
                {item.kind === "listed" ? (
                  item.city.name
                ) : (
                  <>
                    <IconPlus className="size-4 shrink-0" /> Add “{item.name}”
                  </>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

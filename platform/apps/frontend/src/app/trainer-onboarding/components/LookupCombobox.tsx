import { useEffect, useId, useState, type ComponentType } from "react";
import { normalizeLookupName, type LookupKind } from "@trainerr/types";
import { IconLoader, IconPlus, IconSearch, Input, cn } from "@trainerr/ui";
import { useLookupSearch } from "@/api/trainer-onboarding/lookup-search.queries";
import { INPUT } from "./onboarding.styles";

interface LookupComboboxProps {
  id: string;
  // Which list to search (institutions, companies, fields of study, specializations).
  kind: LookupKind;
  // The name (picked from the list or typed); "" = empty.
  value: string;
  onChange: (name: string) => void;
  // Called when a row is chosen (a listed name or "Add …"), after onChange - for picker lists that
  // add the chosen name as a chip and clear the text.
  onSelect?: (name: string) => void;
  onBlur?: () => void;
  placeholder: string;
  icon?: ComponentType<{ className?: string }>;
  invalid?: boolean;
  disabled?: boolean;
}

type Item = { kind: "listed"; id: number; name: string } | { kind: "new"; name: string };

const SEARCH_DELAY_MS = 250;
const collapse = (s: string) => s.trim().replace(/\s+/g, " ");

// Like CityCombobox, but the list is SEARCHED on the server while typing (it can be large):
// matches (approved + the trainer's own pending names) are offered, and when the typed name is
// not listed the last row offers to add it. The value is the NAME - the save sends it and the API
// reuses the row with that name or adds a PENDING one - so a typed name is kept even if the
// trainer never opens the list. Remount (key) to reset the text, e.g. when `kind` changes.
export function LookupCombobox({ id, kind, value, onChange, onSelect, onBlur, placeholder, icon: Icon = IconSearch, invalid, disabled }: LookupComboboxProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState(collapse(value));

  // Search after a short pause in typing.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(collapse(value)), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [value]);

  const { data: options = [], isFetching } = useLookupSearch(kind, query, open && !disabled);

  const typed = normalizeLookupName(value);
  const exact = options.some((o) => normalizeLookupName(o.name) === typed);
  const items: Item[] = [
    ...options.map((o) => ({ kind: "listed" as const, id: o.id, name: o.name })),
    ...(typed.length > 0 && !exact ? [{ kind: "new" as const, name: collapse(value) }] : []),
  ];
  const showList = open && !disabled;
  const itemId = (item: Item) => `${listId}-${item.kind === "listed" ? item.id : "new"}`;

  const choose = (item: Item) => {
    onChange(item.name);
    onSelect?.(item.name);
    setOpen(false);
  };

  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
      <Input
        id={id}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && items[active] ? itemId(items[active]) : undefined}
        aria-invalid={invalid}
        autoComplete="off"
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          // Tidy spaces the same way the API stores the name.
          if (value !== collapse(value)) onChange(collapse(value));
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
      {showList && isFetching && (
        <IconLoader className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-ink-soft" />
      )}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-outline/50 bg-white py-1 shadow-premium"
        >
          {items.length === 0 ? (
            <li className="px-3.5 py-2 text-sm text-ink-soft">{isFetching ? "Searching…" : "Start typing to search"}</li>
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
                  item.name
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

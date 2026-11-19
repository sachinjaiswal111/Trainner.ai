import { useEffect, useId, useState } from "react";
import { SKILL_NAME_MAX_LENGTH, SKILLS_PER_ENTRY_MAX, normalizeLookupName } from "@trainerr/types";
import { IconClose, IconLoader, IconPlus, cn } from "@trainerr/ui";
import { useLookupSearch } from "@/api/trainer-onboarding/lookup-search.queries";

interface SkillsPickerProps {
  id: string;
  // The chosen skill NAMES (the save sends them; the API reuses or adds each one).
  value: string[];
  onChange: (skills: string[]) => void;
  onBlur?: () => void;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
}

type Item = { kind: "listed"; id: number; name: string } | { kind: "new"; name: string };

const SEARCH_DELAY_MS = 250;
const collapse = (s: string) => s.trim().replace(/\s+/g, " ");

// Multi-skill picker: chips + a search box. Typing searches the skills list on the server
// (approved + the trainer's own pending ones); already-chosen skills are hidden; when the typed
// name isn't listed the last row offers to add it (like the city picker). Enter picks, Backspace
// on an empty box removes the last chip. At most SKILLS_PER_ENTRY_MAX.
export function SkillsPicker({ id, value, onChange, onBlur, placeholder = "Search skills — e.g. React", invalid, disabled }: SkillsPickerProps) {
  const listId = useId();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const full = value.length >= SKILLS_PER_ENTRY_MAX;

  useEffect(() => {
    const timer = setTimeout(() => setQuery(collapse(text)), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const { data: options = [], isFetching } = useLookupSearch("skills", query, open && !disabled && !full);

  const chosen = new Set(value.map(normalizeLookupName));
  const typed = normalizeLookupName(text);
  const listed = options.filter((o) => !chosen.has(normalizeLookupName(o.name)));
  const exact = options.some((o) => normalizeLookupName(o.name) === typed) || chosen.has(typed);
  const items: Item[] = [
    ...listed.map((o) => ({ kind: "listed" as const, id: o.id, name: o.name })),
    ...(typed && !exact ? [{ kind: "new" as const, name: collapse(text).slice(0, SKILL_NAME_MAX_LENGTH) }] : []),
  ];
  const showList = open && !disabled && !full;
  const itemId = (item: Item) => `${listId}-${item.kind === "listed" ? item.id : "new"}`;

  const add = (item: Item) => {
    if (full || chosen.has(normalizeLookupName(item.name))) return;
    onChange([...value, item.name]);
    setText("");
    setActive(0);
  };
  const removeAt = (index: number) => onChange(value.filter((_, i) => i !== index));

  return (
    <div className="relative">
      <div
        className={cn(
          "flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-outline/60 bg-white px-2.5 py-1.5 focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/25",
          invalid && "border-destructive",
          disabled && "opacity-60",
        )}
      >
        {value.map((skill, i) => (
          <span key={skill} className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand/10 py-0.5 pr-1 pl-2.5 text-xs font-medium text-brand">
            <span className="truncate">{skill}</span>
            <button
              type="button"
              aria-label={`Remove ${skill}`}
              disabled={disabled}
              onClick={() => removeAt(i)}
              className="rounded-full p-0.5 hover:bg-brand/15 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
            >
              <IconClose className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && items[active] ? itemId(items[active]) : undefined}
          aria-invalid={invalid}
          autoComplete="off"
          disabled={disabled || full}
          value={text}
          maxLength={SKILL_NAME_MAX_LENGTH}
          placeholder={full ? `Up to ${SKILLS_PER_ENTRY_MAX} skills` : value.length ? "Add another…" : placeholder}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            onBlur?.();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && text === "" && value.length > 0) {
              removeAt(value.length - 1);
              return;
            }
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
              if (item) add(item);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="h-8 min-w-32 flex-1 bg-transparent px-1 text-base text-ink outline-none placeholder:text-ink-soft/60 md:text-sm"
        />
        {showList && isFetching && <IconLoader className="size-4 shrink-0 animate-spin text-ink-soft" />}
      </div>

      {showList && (text !== "" || items.length > 0) && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-outline/50 bg-white py-1 shadow-premium"
        >
          {items.length === 0 ? (
            <li className="px-3.5 py-2 text-sm text-ink-soft">{isFetching ? "Searching…" : "Already added"}</li>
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
                  add(item);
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

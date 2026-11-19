import type { SkillOption } from "@trainerr/types";

// A saved entry's skills as small tags (cards of the work / training lists).
export function SkillTags({ skills }: { skills: SkillOption[] }) {
  if (skills.length === 0) return null;
  return (
    <ul aria-label="Skills" className="mt-2 flex flex-wrap gap-1.5">
      {skills.map((s) => (
        <li key={s.id} className="rounded-full bg-surface-low px-2.5 py-0.5 text-xs font-medium text-ink">
          {s.name}
        </li>
      ))}
    </ul>
  );
}

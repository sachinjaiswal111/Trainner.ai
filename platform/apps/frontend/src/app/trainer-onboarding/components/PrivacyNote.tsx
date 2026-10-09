import type { ReactNode } from "react";
import { IconLock } from "@trainerr/ui";

// Lock + reassurance line under a step's cards.
export function PrivacyNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-outline/50 bg-surface-low px-4 py-3 text-sm text-ink-soft">
      <IconLock className="mt-0.5 size-4 shrink-0 text-brand" />
      <p>{children}</p>
    </div>
  );
}

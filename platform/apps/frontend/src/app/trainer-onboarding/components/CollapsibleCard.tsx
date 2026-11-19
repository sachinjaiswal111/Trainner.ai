import { useId, useState, type ComponentType, type ReactNode } from "react";
import { IconChevronDown, cn } from "@trainerr/ui";

interface CollapsibleCardProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  optional?: boolean;
  // Number of saved entries, shown as a badge next to the title (hidden when 0/undefined).
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}

// Profile-details section card: icon + title (+ count / Optional) + subtitle, expands on click.
export function CollapsibleCard({ icon: Icon, title, subtitle, optional, count, defaultOpen = false, children }: CollapsibleCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();

  return (
    <section className="rounded-2xl border border-outline/30 bg-white shadow-premium">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-left focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none sm:p-5"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-low text-brand">
          <Icon className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
            {title}
            {!!count && (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-surface-container px-2 py-0.5 text-xs font-semibold text-ink">
                {count}
              </span>
            )}
            {optional && <span className="text-[11px] font-medium text-ink-soft">Optional</span>}
          </span>
          {subtitle && <span className="mt-0.5 block text-sm text-ink-soft">{subtitle}</span>}
        </span>
        <IconChevronDown className={cn("size-5 shrink-0 text-ink-soft transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id={bodyId} className="px-4 pb-4 sm:px-5 sm:pb-5">
          {children}
        </div>
      )}
    </section>
  );
}

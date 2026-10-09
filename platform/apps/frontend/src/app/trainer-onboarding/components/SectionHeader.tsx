import type { ComponentType, ReactNode } from "react";

interface SectionHeaderProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
}

// Card heading: icon + title (+ badge) and a one-line subtitle.
export function SectionHeader({ icon: Icon, title, subtitle, badge }: SectionHeaderProps) {
  return (
    <div className="mb-4">
      <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink">
        <Icon className="size-[18px] shrink-0 text-brand" />
        {title}
        {badge}
      </h2>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
    </div>
  );
}

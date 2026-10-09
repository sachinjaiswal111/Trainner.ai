import type { ReactNode } from "react";
import { cn } from "@trainerr/ui";

export function OnboardingCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-outline/30 bg-white p-5 shadow-premium sm:p-6", className)}>
      {children}
    </section>
  );
}

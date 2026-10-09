import type { ReactNode } from "react";
import { Button, IconArrowLeft, IconArrowRight, IconLoader, cn } from "@trainerr/ui";
import { BTN_PRIMARY, BTN_SECONDARY } from "./onboarding.styles";

interface StepFooterProps {
  onBack?: () => void;
  nextLabel?: string;
  // Submit a <form id=...> (preferred, keeps Enter-to-submit) or handle the click.
  nextForm?: string;
  onNext?: () => void;
  loading?: boolean;
  disabled?: boolean;
  // Secondary action next to the primary button (e.g. "Skip"); its own row on phones.
  note?: ReactNode;
}

// Back / Continue row. Sticks to the bottom on phones so Continue is always reachable.
export function StepFooter({ onBack, nextLabel = "Continue", nextForm, onNext, loading, disabled, note }: StepFooterProps) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-20 -mx-4 mt-8 border-t border-outline/40 bg-surface/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur",
        "sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {onBack && (
          <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={onBack}>
            <IconArrowLeft /> Back
          </Button>
        )}
        <span className="flex-1" />
        {note && <div className="max-sm:order-first max-sm:w-full max-sm:text-center">{note}</div>}
        <Button
          type={nextForm ? "submit" : "button"}
          form={nextForm}
          onClick={onNext}
          disabled={disabled || loading}
          className={cn(BTN_PRIMARY, "max-sm:flex-1")}
        >
          {loading && <IconLoader className="animate-spin" />}
          {nextLabel}
          {!loading && <IconArrowRight />}
        </Button>
      </div>
    </div>
  );
}

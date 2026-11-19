import type { ReactNode } from "react";
import { IconAlert, Label } from "@trainerr/ui";

interface FormFieldProps {
  htmlFor: string;
  label: string;
  optional?: boolean; // adds a muted "(optional)"
  help?: string;
  error?: string;
  // Right-aligned under the control, e.g. "42/120".
  counter?: string;
  className?: string;
  children: ReactNode;
}

// Label + control + (error | help). The error replaces the help text.
export function FormField({ htmlFor, label, optional, help, error, counter, className, children }: FormFieldProps) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} className="mb-1.5 text-sm font-medium text-ink">
        {label}
        {optional && <span className="font-normal text-ink-soft">(optional)</span>}
      </Label>
      {children}
      <div className="flex items-start gap-3">
        {error ? (
          <p role="alert" className="mt-1.5 flex flex-1 items-center gap-1 text-xs text-destructive">
            <IconAlert className="size-3.5 shrink-0" />
            {error}
          </p>
        ) : (
          help && <p className="mt-1.5 flex-1 text-xs text-ink-soft">{help}</p>
        )}
        {counter && <p className="mt-1.5 ml-auto shrink-0 text-xs text-ink-soft tabular-nums">{counter}</p>}
      </div>
    </div>
  );
}

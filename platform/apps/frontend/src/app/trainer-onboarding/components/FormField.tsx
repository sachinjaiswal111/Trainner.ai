import type { ReactNode } from "react";
import { IconAlert, Label } from "@trainerr/ui";

interface FormFieldProps {
  htmlFor: string;
  label: string;
  help?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

// Label + control + (error | help). The error replaces the help text.
export function FormField({ htmlFor, label, help, error, className, children }: FormFieldProps) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} className="mb-1.5 text-sm font-medium text-ink">
        {label}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-destructive">
          <IconAlert className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        help && <p className="mt-1.5 text-xs text-ink-soft">{help}</p>
      )}
    </div>
  );
}

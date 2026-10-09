import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { OTP_LENGTH } from "@trainerr/types";

interface OtpInputProps {
  value: string; // contiguous digits, 0..OTP_LENGTH
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}

// One box per digit. Typing advances, Backspace goes back, paste / SMS autofill fills all.
export function OtpInput({ value, onChange, onComplete, disabled, invalid, autoFocus }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const commit = (next: string) => {
    const digits = next.replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(digits);
    refs.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
    if (digits.length === OTP_LENGTH) onComplete?.(digits);
  };

  const onInput = (i: number, raw: string) => {
    const typed = raw.replace(/\D/g, "");
    if (!typed) return;
    // Several digits at once = autofill into one box.
    if (typed.length > 1) return commit(typed);
    commit(value.slice(0, i) + typed + value.slice(i + 1));
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Backspace") return;
    e.preventDefault();
    const at = value[i] ? i : i - 1;
    if (at < 0) return;
    onChange(value.slice(0, at) + value.slice(at + 1));
    refs.current[at]?.focus();
  };

  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    commit(pasted);
  };

  return (
    <div className="flex gap-2 sm:gap-2.5" onPaste={onPaste}>
      {Array.from({ length: OTP_LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid || undefined}
          value={value[i] ?? ""}
          disabled={disabled}
          onChange={(e) => onInput(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className="size-11 min-w-0 rounded-lg border border-outline/70 bg-white text-center text-lg font-semibold text-ink transition outline-none focus:border-brand focus:ring-2 focus:ring-brand/25 disabled:opacity-60 aria-invalid:border-destructive sm:size-12"
        />
      ))}
    </div>
  );
}

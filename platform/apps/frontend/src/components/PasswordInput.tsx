import { useState, type ComponentProps } from "react";
import { IconEyeOff, IconView, Input, cn } from "@trainerr/ui";

// Password field with a show/hide toggle. Forwards everything (incl. react-hook-form register) to <Input>.
export function PasswordInput({ className, ...props }: Omit<ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-11", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-soft hover:text-brand"
      >
        {visible ? <IconEyeOff className="size-4" /> : <IconView className="size-4" />}
      </button>
    </div>
  );
}

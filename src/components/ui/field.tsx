"use client";

import { forwardRef, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/client/cn";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  trailing?: React.ReactNode;
};

/** Labelled input with accessible hint + inline error wiring (aria-describedby / aria-invalid). */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, trailing, className, id, ...rest },
  ref,
) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = `${inputId}-hint`;
  const errId = `${inputId}-err`;
  const describedBy = [hint ? hintId : null, error ? errId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-bold">{label}</label>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-12 w-full rounded-[var(--radius-control)] bg-[var(--bg-sunk)] px-4 text-base text-[var(--fg)]",
            "ring-1 ring-[var(--line)] placeholder:text-[var(--fg-muted)]/70",
            "transition-shadow duration-[var(--duration-fast)] focus:ring-2 focus:ring-signal focus:outline-none",
            error && "ring-2 ring-danger",
            trailing && "pr-12",
            className,
          )}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {hint && !error && <div id={hintId} className="text-sm text-[var(--fg-muted)]">{hint}</div>}
      {error && <p id={errId} role="alert" className="text-sm font-bold text-danger">{error}</p>}
    </div>
  );
});

export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, "type" | "trailing">>(function PasswordField(props, ref) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      ref={ref}
      type={shown ? "text" : "password"}
      spellCheck={false}
      autoCapitalize="off"
      {...props}
      trailing={
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="grid size-10 place-items-center rounded-[var(--radius-control)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      }
    />
  );
});

"use client";

import { useRef } from "react";
import { cn } from "@/lib/client/cn";

/**
 * Six single-digit boxes: auto-advance, backspace-to-previous, arrow keys,
 * full-code paste, and SMS autofill (autocomplete="one-time-code" on box 1).
 */
export function OtpInput({
  value, onChange, onComplete, invalid, disabled, describedBy,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, 6);
    onChange(clean);
    if (clean.length === 6) onComplete?.(clean);
    return clean;
  };

  return (
    <fieldset className="flex gap-2 sm:gap-3" aria-describedby={describedBy} disabled={disabled}>
      <legend className="sr-only">Verification code, 6 digits</legend>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(n) => { refs.current[i] = n; }}
          inputMode="numeric"
          pattern="\d*"
          maxLength={i === 0 ? 6 : 1}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1} of 6`}
          aria-invalid={invalid || undefined}
          value={d}
          className={cn(
            "font-display h-14 w-11 rounded-[var(--radius-control)] bg-[var(--bg-sunk)] text-center text-2xl font-bold sm:h-16 sm:w-13",
            "ring-1 ring-[var(--line)] focus:ring-2 focus:ring-signal focus:outline-none",
            invalid && "ring-2 ring-danger",
          )}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length > 1) {
              const c = commit(v); // autofill / paste into a box
              refs.current[Math.min(c.length, 5)]?.focus();
              return;
            }
            const arr = digits.slice();
            arr[i] = v;
            const c = commit(arr.join(""));
            if (v && i < 5) refs.current[Math.min(i + 1, c.length)]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) {
              refs.current[i - 1]?.focus();
              const arr = digits.slice();
              arr[i - 1] = "";
              commit(arr.join(""));
              e.preventDefault();
            }
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (/\d/.test(text)) {
              e.preventDefault();
              const c = commit(text);
              refs.current[Math.min(c.length, 5)]?.focus();
            }
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </fieldset>
  );
}

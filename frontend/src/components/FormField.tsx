import type { ReactNode } from "react";

export interface FieldControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  /** Error ring for the input's frame; merge it if the input needs its own classes. */
  className?: string;
}

// A red ring next to the message makes the invalid field easy to spot; the
// message and aria-invalid carry the meaning for non-colour users.
const invalidClass = "ring-1 ring-rose-400/70";

interface FormFieldProps {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  /** Receives the aria wiring and error styling for the input. */
  children: (control: FieldControlProps) => ReactNode;
}

export function FormField({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: FormFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-white">
        {label}
        {optional && (
          <span className="ml-1 font-normal text-white/50">(optional)</span>
        )}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
        className: error ? invalidClass : undefined,
      })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-white/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

import type { ChangeEvent, ComponentProps } from "react";

import { GlassInput } from "@/components/ui/glass-input";
import { formatPhoneInput } from "@/lib/phone-format";

type PhoneInputProps = Omit<ComponentProps<typeof GlassInput>, "type">;

/**
 * International phone field: groups the digits as they're typed or pasted
 * ("+48 512 345 678"). Uncontrolled like the other inputs, so React Hook
 * Form's register() works with it; the form turns the value back into
 * "+48512345678" (toPhoneValue).
 */
export function PhoneInput({ onChange, ...props }: PhoneInputProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const formatted = formatPhoneInput(input.value, input.selectionStart ?? input.value.length);
    // Rewritten before onChange runs, so the form reads the formatted value.
    if (formatted.value !== input.value) {
      input.value = formatted.value;
      input.setSelectionRange(formatted.cursor, formatted.cursor);
    }
    onChange?.(event);
  }

  return <GlassInput type="tel" {...props} onChange={handleChange} />;
}

import { AsYouType } from "libphonenumber-js";

// E.164: a phone number has at most 15 digits, country code included.
const MAX_DIGITS = 15;

function digitsOf(text: string): string {
  return text.replace(/\D/g, "");
}

/**
 * Groups an international number the way its country writes it, e.g.
 * "48512345678" → "+48 512 345 678". Anything that isn't a digit is dropped
 * and the "+" is added; a lone "+" stays so the user sees what they typed.
 * Too long for its country, the digits after the country code stay ungrouped.
 */
export function formatPhone(text: string): string {
  const digits = digitsOf(text).slice(0, MAX_DIGITS);
  if (!digits) return text.includes("+") ? "+" : "";
  return new AsYouType().input(`+${digits}`);
}

/** What the backend stores: "+48 512 345 678" → "+48512345678"; "" without digits. */
export function toPhoneValue(display: string): string {
  const digits = digitsOf(display);
  return digits ? `+${digits}` : "";
}

/**
 * Formats a value the user just changed and finds where the cursor goes: after
 * the same digit as before, since formatting adds and removes spaces around it.
 */
export function formatPhoneInput(
  value: string,
  cursor: number,
): { value: string; cursor: number } {
  const formatted = formatPhone(value);
  const digitsBefore = Math.min(digitsOf(value.slice(0, cursor)).length, MAX_DIGITS);

  // Never before the "+": nothing can be typed there.
  if (digitsBefore === 0) return { value: formatted, cursor: formatted ? 1 : 0 };

  let seen = 0;
  for (let index = 0; index < formatted.length; index++) {
    if (/\d/.test(formatted[index]) && ++seen === digitsBefore) {
      return { value: formatted, cursor: index + 1 };
    }
  }
  return { value: formatted, cursor: formatted.length };
}

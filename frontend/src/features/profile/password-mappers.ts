import { ApiError, NetworkError } from "@/api/http";
import {
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
} from "@/lib/error-messages";

// Pure functions (no React, no form library) so they can be unit-tested on their own.

// Backend field names that have an input in the password form.
const passwordFields = ["currentPassword", "newPassword"] as const;
export type PasswordField = (typeof passwordFields)[number];

export const WRONG_CURRENT_PASSWORD = "Current password is incorrect.";

export type PasswordServerErrors =
  | { kind: "fields"; errors: [PasswordField, string][] }
  | { kind: "form"; message: string };

/** Decides where a failed password change's error is shown: under fields or above the button. */
export function getPasswordServerErrors(error: unknown): PasswordServerErrors {
  const fieldErrors = toFieldErrors(error);
  if (fieldErrors.length > 0) return { kind: "fields", errors: fieldErrors };
  return {
    kind: "form",
    message: error instanceof NetworkError ? NETWORK_ERROR_MESSAGE : GENERIC_ERROR_MESSAGE,
  };
}

function toFieldErrors(error: unknown): [PasswordField, string][] {
  if (!(error instanceof ApiError)) return [];

  if (error.code === "INVALID_CREDENTIALS") return [["currentPassword", WRONG_CURRENT_PASSWORD]];

  if (error.code === "VALIDATION_ERROR") {
    return Object.entries(error.fieldErrors)
      .filter((entry): entry is [PasswordField, string] => isPasswordField(entry[0]))
      .map(([field, message]) =>
        // The backend also rejects a current password under 8 characters. No
        // account has one that short, so it's simply the wrong password.
        field === "currentPassword" ? [field, WRONG_CURRENT_PASSWORD] : [field, message],
      );
  }

  return [];
}

function isPasswordField(field: string): field is PasswordField {
  return (passwordFields as readonly string[]).includes(field);
}

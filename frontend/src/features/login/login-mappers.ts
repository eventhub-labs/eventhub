import { ApiError, NetworkError } from "@/api/http";
import {
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
} from "@/lib/error-messages";

// Pure functions (no React, no form library) so they can be unit-tested on their own.

// Backend field names that have an input in the login form.
const loginFields = ["email", "password"] as const;
export type LoginField = (typeof loginFields)[number];

export type LoginServerErrors =
  | { kind: "wrong-credentials"; message: string }
  | { kind: "fields"; errors: [LoginField, string][] }
  | { kind: "form"; message: string };

/** Decides how a failed login request is shown in the form. */
export function getLoginServerErrors(error: unknown): LoginServerErrors {
  if (error instanceof ApiError && error.code === "INVALID_CREDENTIALS") {
    // Own wording instead of the backend's message, so the UI text doesn't
    // depend on it. Like the backend, it doesn't say which of the two was wrong.
    return { kind: "wrong-credentials", message: "Wrong email or password." };
  }

  if (error instanceof ApiError && error.code === "VALIDATION_ERROR") {
    const errors = Object.entries(error.fieldErrors).filter(
      (entry): entry is [LoginField, string] => isLoginField(entry[0]),
    );
    if (errors.length > 0) return { kind: "fields", errors };
  }

  if (error instanceof NetworkError) {
    return { kind: "form", message: NETWORK_ERROR_MESSAGE };
  }
  return { kind: "form", message: GENERIC_ERROR_MESSAGE };
}

function isLoginField(field: string): field is LoginField {
  return (loginFields as readonly string[]).includes(field);
}

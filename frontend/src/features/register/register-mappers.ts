import { ApiError, NetworkError } from "@/api/http";
import type { RegisterFormOutput } from "@/features/register/register-schema";
import {
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
} from "@/lib/error-messages";
import type { RegisterRequest } from "@/types/auth";

// Pure functions (no React, no form library) so they can be unit-tested on their own.

// Backend field names that have an input in the register form.
const registerFields = ["email", "username", "name", "surname", "password"] as const;
export type RegisterField = (typeof registerFields)[number];

export type RegisterServerErrors =
  | { kind: "fields"; errors: [RegisterField, string][] }
  | { kind: "form"; message: string };

export function toRegisterRequest(values: RegisterFormOutput): RegisterRequest {
  return {
    email: values.email,
    username: values.username,
    // Blank optional fields are left out so the backend stores NULL rather than "".
    name: values.name || undefined,
    surname: values.surname || undefined,
    password: values.password,
  };
}

/** Decides where a failed register request's error is shown: under fields or above the button. */
export function getRegisterServerErrors(error: unknown): RegisterServerErrors {
  const fieldErrors = toFieldErrors(error);
  if (fieldErrors.length > 0) return { kind: "fields", errors: fieldErrors };
  return { kind: "form", message: toFormMessage(error) };
}

function toFieldErrors(error: unknown): [RegisterField, string][] {
  if (!(error instanceof ApiError)) return [];

  if (error.code === "USER_ALREADY_EXISTS") {
    // Email and username share this code; only the message tells them apart
    // (AuthService.register). Unknown wording falls back to a form-level error.
    if (error.message.startsWith("Email")) return [["email", error.message]];
    if (error.message.startsWith("Username")) return [["username", error.message]];
    return [];
  }

  if (error.code === "VALIDATION_ERROR") {
    return Object.entries(error.fieldErrors).filter(
      (entry): entry is [RegisterField, string] => isRegisterField(entry[0]),
    );
  }

  return [];
}

function toFormMessage(error: unknown): string {
  if (error instanceof NetworkError) return NETWORK_ERROR_MESSAGE;
  if (error instanceof ApiError && error.code === "USER_ALREADY_EXISTS") {
    return error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}

function isRegisterField(field: string): field is RegisterField {
  return (registerFields as readonly string[]).includes(field);
}

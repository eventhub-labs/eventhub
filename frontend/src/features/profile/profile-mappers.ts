import { ApiError, NetworkError } from "@/api/http";
import type {
  ProfileFormOutput,
  ProfileFormValues,
} from "@/features/profile/profile-schema";
import {
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
} from "@/lib/error-messages";
import { formatPhone } from "@/lib/phone-format";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile, UpdateProfileRequest } from "@/types/user";

// Pure functions (no React, no form library) so they can be unit-tested on their own.

// Backend field names that have an input in the personal information form.
const profileFields = ["name", "surname", "username", "email", "phone", "aboutMe"] as const;
export type ProfileField = (typeof profileFields)[number];

export const PHONE_REMOVAL_MESSAGE =
  "Your phone number can't be removed yet. Enter a new one instead.";

export type ProfileUpdate =
  | { kind: "request"; request: UpdateProfileRequest }
  | { kind: "unchanged" }
  | { kind: "field-error"; field: ProfileField; message: string };

export type ProfileServerErrors =
  | { kind: "fields"; errors: [ProfileField, string][] }
  | { kind: "form"; message: string };

/** The form's starting values; the session stands in until the profile is loaded. */
export function toProfileFormValues(
  profile: CurrentUserProfile | null,
  fallback: SessionUser,
): ProfileFormValues {
  const saved = profile ?? fallback;
  return {
    name: saved.name ?? "",
    surname: saved.surname ?? "",
    username: saved.username,
    email: saved.email,
    phone: formatPhone(profile?.phone ?? ""),
    aboutMe: profile?.aboutMe ?? "",
  };
}

/**
 * Only the fields that differ from the saved profile: the backend treats a
 * missing field as "keep", and an unchanged empty phone sent as "" would be
 * rejected.
 */
export function toProfileUpdate(
  values: ProfileFormOutput,
  saved: CurrentUserProfile,
): ProfileUpdate {
  const request: UpdateProfileRequest = {};
  for (const field of profileFields) {
    if (values[field] !== (saved[field] ?? "")) request[field] = values[field];
  }
  // The backend has no way to clear a phone number yet ("" fails its pattern).
  if (request.phone === "") {
    return { kind: "field-error", field: "phone", message: PHONE_REMOVAL_MESSAGE };
  }
  if (Object.keys(request).length === 0) return { kind: "unchanged" };
  return { kind: "request", request };
}

export function toSessionUser(profile: CurrentUserProfile): SessionUser {
  return {
    email: profile.email,
    username: profile.username,
    name: profile.name,
    surname: profile.surname,
    imgUrl: profile.imgUrl,
  };
}

/** Decides where a failed save's error is shown: under fields or next to the buttons. */
export function getProfileServerErrors(error: unknown): ProfileServerErrors {
  const fieldErrors = toFieldErrors(error);
  if (fieldErrors.length > 0) return { kind: "fields", errors: fieldErrors };
  return { kind: "form", message: toFormMessage(error) };
}

function toFieldErrors(error: unknown): [ProfileField, string][] {
  if (!(error instanceof ApiError)) return [];

  if (error.code === "USER_ALREADY_EXISTS") {
    // Email and username share this code; only the message tells them apart
    // (UserService.modifyProfileInfo). Unknown wording falls back to a form-level error.
    if (error.message.startsWith("Email")) return [["email", error.message]];
    if (error.message.startsWith("Username")) return [["username", error.message]];
    return [];
  }

  if (error.code === "VALIDATION_ERROR") {
    return Object.entries(error.fieldErrors).filter(
      (entry): entry is [ProfileField, string] => isProfileField(entry[0]),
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

function isProfileField(field: string): field is ProfileField {
  return (profileFields as readonly string[]).includes(field);
}

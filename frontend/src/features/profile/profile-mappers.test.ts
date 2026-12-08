import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/api/http";
import {
  getProfileServerErrors,
  PHONE_REMOVAL_MESSAGE,
  toProfileFormValues,
  toProfileUpdate,
  toSessionUser,
} from "@/features/profile/profile-mappers";
import type { ProfileFormOutput } from "@/features/profile/profile-schema";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

const saved: CurrentUserProfile = {
  username: "alex",
  name: "Alex",
  surname: null,
  imgUrl: "avatar.png",
  phone: "+48512345678",
  email: "alex@example.com",
  aboutMe: null,
  created_at: "2026-12-08T19:28:01.738927Z",
};

/** The form showing exactly what's saved. */
const unchanged: ProfileFormOutput = {
  name: "Alex",
  surname: "",
  username: "alex",
  email: "alex@example.com",
  phone: "+48512345678",
  aboutMe: "",
};

describe("toProfileFormValues", () => {
  const session: SessionUser = {
    email: "old@example.com",
    username: "old",
    name: null,
    surname: "Old",
    imgUrl: null,
  };

  it("fills every field from the profile, with empty strings for missing values", () => {
    expect(toProfileFormValues(saved, session)).toStrictEqual({
      ...unchanged,
      // Grouped like PhoneInput shows a typed number.
      phone: "+48 512 345 678",
    });
  });

  it("falls back to the session while the profile isn't loaded", () => {
    expect(toProfileFormValues(null, session)).toStrictEqual({
      name: "",
      surname: "Old",
      username: "old",
      email: "old@example.com",
      phone: "",
      aboutMe: "",
    });
  });
});

describe("toProfileUpdate", () => {
  it("sends only the fields that changed", () => {
    expect(
      toProfileUpdate({ ...unchanged, surname: "Smith", aboutMe: "**Hi**" }, saved),
    ).toStrictEqual({ kind: "request", request: { surname: "Smith", aboutMe: "**Hi**" } });
  });

  it("sends an empty string to clear a name or About you", () => {
    const withAbout = { ...saved, aboutMe: "Hi" };

    expect(toProfileUpdate({ ...unchanged, name: "", aboutMe: "" }, withAbout)).toStrictEqual({
      kind: "request",
      request: { name: "", aboutMe: "" },
    });
  });

  it("reports nothing to send when the form matches the saved profile", () => {
    expect(toProfileUpdate(unchanged, saved)).toStrictEqual({ kind: "unchanged" });
  });

  it("doesn't send an empty phone that was empty before", () => {
    const noPhone = { ...saved, phone: null };

    expect(toProfileUpdate({ ...unchanged, phone: "", name: "Ada" }, noPhone)).toStrictEqual({
      kind: "request",
      request: { name: "Ada" },
    });
  });

  it("refuses to remove a saved phone, which the backend can't do", () => {
    expect(toProfileUpdate({ ...unchanged, phone: "", name: "Ada" }, saved)).toStrictEqual({
      kind: "field-error",
      field: "phone",
      message: PHONE_REMOVAL_MESSAGE,
    });
  });
});

describe("toSessionUser", () => {
  it("keeps the fields the session holds", () => {
    expect(toSessionUser(saved)).toStrictEqual({
      email: "alex@example.com",
      username: "alex",
      name: "Alex",
      surname: null,
      imgUrl: "avatar.png",
    });
  });
});

describe("getProfileServerErrors", () => {
  const conflict = (message: string) =>
    new ApiError(409, { code: "USER_ALREADY_EXISTS", message });

  it("puts a taken email under the email field", () => {
    expect(getProfileServerErrors(conflict("Email already taken"))).toStrictEqual({
      kind: "fields",
      errors: [["email", "Email already taken"]],
    });
  });

  it("puts a taken username under the username field", () => {
    expect(getProfileServerErrors(conflict("Username already taken"))).toStrictEqual({
      kind: "fields",
      errors: [["username", "Username already taken"]],
    });
  });

  it("shows a conflict with unknown wording next to the buttons", () => {
    expect(getProfileServerErrors(conflict("Account already exists"))).toStrictEqual({
      kind: "form",
      message: "Account already exists",
    });
  });

  it("maps backend validation errors to the matching fields only", () => {
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: {
        phone: "must match \"^\\+[1-9]\\d{7,14}$\"",
        aboutMe: "size must be between 0 and 1000",
        imgUrl: "size must be between 0 and 512",
      },
    });

    expect(getProfileServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [
        ["phone", "must match \"^\\+[1-9]\\d{7,14}$\""],
        ["aboutMe", "size must be between 0 and 1000"],
      ],
    });
  });

  it("explains a network failure", () => {
    const error = new NetworkError(new TypeError("Failed to fetch"));

    expect(getProfileServerErrors(error)).toStrictEqual({
      kind: "form",
      message: "Couldn't reach the server. Check your connection and try again.",
    });
  });

  it.each<[string, unknown]>([
    ["a server error", new ApiError(500, { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." })],
    ["a validation error for a field the form doesn't have", new ApiError(400, { code: "VALIDATION_ERROR", errors: { imgUrl: "too long" } })],
    ["an unexpected exception", new Error("boom")],
  ])("shows a generic message for %s", (_case, error) => {
    expect(getProfileServerErrors(error)).toStrictEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
  });
});

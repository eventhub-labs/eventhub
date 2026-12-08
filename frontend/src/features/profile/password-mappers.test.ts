import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/api/http";
import { getPasswordServerErrors } from "@/features/profile/password-mappers";

describe("getPasswordServerErrors", () => {
  it("puts a wrong current password under its field", () => {
    const error = new ApiError(401, {
      code: "INVALID_CREDENTIALS",
      message: "Current password is incorrect",
    });

    expect(getPasswordServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["currentPassword", "Current password is incorrect."]],
    });
  });

  it("calls a current password the backend finds too short incorrect", () => {
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: { currentPassword: "size must be between 8 and 255" },
    });

    expect(getPasswordServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["currentPassword", "Current password is incorrect."]],
    });
  });

  it("keeps the backend's message for the new password", () => {
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: { newPassword: "size must be between 8 and 255", other: "ignored" },
    });

    expect(getPasswordServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["newPassword", "size must be between 8 and 255"]],
    });
  });

  it("explains a network failure", () => {
    expect(getPasswordServerErrors(new NetworkError(new TypeError("Failed to fetch")))).toStrictEqual({
      kind: "form",
      message: "Couldn't reach the server. Check your connection and try again.",
    });
  });

  it("shows a generic message for anything else", () => {
    const error = new ApiError(500, { code: "INTERNAL_ERROR", message: "Boom" });

    expect(getPasswordServerErrors(error)).toStrictEqual({
      kind: "form",
      message: "Something went wrong. Please try again.",
    });
  });
});

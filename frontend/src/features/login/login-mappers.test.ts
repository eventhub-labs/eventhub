import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/api/http";
import { getLoginServerErrors } from "@/features/login/login-mappers";

describe("getLoginServerErrors", () => {
  it("reports wrong credentials with its own wording", () => {
    const error = new ApiError(401, {
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });

    expect(getLoginServerErrors(error)).toStrictEqual({
      kind: "wrong-credentials",
      message: "Wrong email or password.",
    });
  });

  it("maps backend validation errors to the matching fields only", () => {
    // Shape copied from a real 400 response of POST /auth/login.
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: {
        password: "must not be blank",
        rememberMe: "unknown field",
        email: "must be a well-formed email address",
      },
    });

    expect(getLoginServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [
        ["password", "must not be blank"],
        ["email", "must be a well-formed email address"],
      ],
    });
  });

  it("falls back to a form message when no validation error has a field in the form", () => {
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: { rememberMe: "unknown field" },
    });

    expect(getLoginServerErrors(error)).toStrictEqual({
      kind: "form",
      message: "Something went wrong. Please try again.",
    });
  });

  it("explains a network failure", () => {
    const error = new NetworkError(new TypeError("Failed to fetch"));

    expect(getLoginServerErrors(error)).toStrictEqual({
      kind: "form",
      message: "Couldn't reach the server. Check your connection and try again.",
    });
  });

  it.each<[string, unknown]>([
    ["a server error", new ApiError(500, { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." })],
    ["a 401 that isn't about credentials", new ApiError(401, null)],
    ["an unexpected exception", new Error("boom")],
    ["a thrown non-error value", "boom"],
  ])("shows a generic message for %s", (_case, error) => {
    expect(getLoginServerErrors(error)).toStrictEqual({
      kind: "form",
      message: "Something went wrong. Please try again.",
    });
  });
});

import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/api/http";
import {
  getRegisterServerErrors,
  toRegisterRequest,
} from "@/features/register/register-mappers";
import type { RegisterFormOutput } from "@/features/register/register-schema";

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

describe("toRegisterRequest", () => {
  const values: RegisterFormOutput = {
    email: "alex@example.com",
    username: "alex",
    name: "Alex",
    surname: "Smith",
    password: "password123",
    confirmPassword: "password123",
  };

  it("keeps the filled fields and drops confirmPassword", () => {
    expect(toRegisterRequest(values)).toStrictEqual({
      email: "alex@example.com",
      username: "alex",
      name: "Alex",
      surname: "Smith",
      password: "password123",
    });
  });

  it("leaves blank optional names out of the JSON body", () => {
    const request = toRegisterRequest({ ...values, name: "", surname: "" });

    // Checked after serialisation because that's what reaches the backend.
    expect(JSON.parse(JSON.stringify(request))).toStrictEqual({
      email: "alex@example.com",
      username: "alex",
      password: "password123",
    });
  });
});

describe("getRegisterServerErrors", () => {
  const conflict = (message: string) =>
    new ApiError(409, { code: "USER_ALREADY_EXISTS", message });

  it("puts a taken email under the email field", () => {
    expect(getRegisterServerErrors(conflict("Email already taken"))).toStrictEqual({
      kind: "fields",
      errors: [["email", "Email already taken"]],
    });
  });

  it("puts a taken username under the username field", () => {
    expect(getRegisterServerErrors(conflict("Username already taken"))).toStrictEqual({
      kind: "fields",
      errors: [["username", "Username already taken"]],
    });
  });

  it("shows a conflict with unknown wording above the form", () => {
    expect(getRegisterServerErrors(conflict("Account already exists"))).toStrictEqual({
      kind: "form",
      message: "Account already exists",
    });
  });

  it("maps backend validation errors to the matching fields only", () => {
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: {
        email: "must be a well-formed email address",
        phone: "must match \"^\\+[1-9]\\d{7,14}$\"",
        password: "size must be between 8 and 255",
      },
    });

    expect(getRegisterServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [
        ["email", "must be a well-formed email address"],
        ["password", "size must be between 8 and 255"],
      ],
    });
  });

  it("falls back to a form message when no validation error has a field in the form", () => {
    const error = new ApiError(400, {
      code: "VALIDATION_ERROR",
      errors: { phone: "must match \"^\\+[1-9]\\d{7,14}$\"" },
    });

    expect(getRegisterServerErrors(error)).toStrictEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
  });

  it("explains a network failure", () => {
    const error = new NetworkError(new TypeError("Failed to fetch"));

    expect(getRegisterServerErrors(error)).toStrictEqual({
      kind: "form",
      message: "Couldn't reach the server. Check your connection and try again.",
    });
  });

  it.each<[string, unknown]>([
    ["a server error", new ApiError(500, { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." })],
    ["an error response without a body", new ApiError(502, null)],
    ["an unexpected exception", new Error("boom")],
    ["a thrown non-error value", "boom"],
  ])("shows a generic message for %s", (_case, error) => {
    expect(getRegisterServerErrors(error)).toStrictEqual({
      kind: "form",
      message: GENERIC_MESSAGE,
    });
  });
});

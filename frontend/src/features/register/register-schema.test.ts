import { describe, expect, it } from "vitest";

import {
  registerSchema,
  type RegisterFormValues,
} from "@/features/register/register-schema";

// Limits are written out (not read from the schema's constants) because they
// document the backend contract in RegisterRequestDTO.java: changing a limit
// on one side only should fail here.

const valid: RegisterFormValues = {
  email: "alex@example.com",
  username: "alex",
  name: "",
  surname: "",
  password: "password123",
  confirmPassword: "password123",
};

/** First message for a field, i.e. the one the form shows under it. */
function firstErrorFor(
  values: RegisterFormValues,
  field: keyof RegisterFormValues,
): string | undefined {
  const result = registerSchema.safeParse(values);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
}

describe("registerSchema", () => {
  it("accepts valid input with the optional names left blank", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("trims text fields but keeps passwords exactly as typed", () => {
    const parsed = registerSchema.parse({
      email: "  alex@example.com ",
      username: " alex ",
      name: " Alex ",
      surname: " Smith ",
      password: " password123 ",
      confirmPassword: " password123 ",
    });

    expect(parsed).toStrictEqual({
      email: "alex@example.com",
      username: "alex",
      name: "Alex",
      surname: "Smith",
      password: " password123 ",
      confirmPassword: " password123 ",
    });
  });

  it.each<[string, Partial<RegisterFormValues>]>([
    ["the shortest username", { username: "abc" }],
    ["the longest username", { username: "a".repeat(100) }],
    ["the longest name and surname", { name: "a".repeat(100), surname: "a".repeat(100) }],
    ["the shortest password", { password: "a".repeat(8), confirmPassword: "a".repeat(8) }],
    ["the longest password", { password: "a".repeat(255), confirmPassword: "a".repeat(255) }],
  ])("accepts %s", (_case, override) => {
    expect(registerSchema.safeParse({ ...valid, ...override }).success).toBe(true);
  });

  it.each<[string, Partial<RegisterFormValues>, keyof RegisterFormValues, string]>([
    ["email is empty", { email: "" }, "email", "Email is required"],
    ["email is only spaces", { email: "   " }, "email", "Email is required"],
    ["email is malformed", { email: "alex@" }, "email", "Enter a valid email address"],
    // 244 + "@example.com" (12) = 256 characters.
    ["email is too long", { email: `${"a".repeat(244)}@example.com` }, "email", "Email must be at most 255 characters"],
    ["username is empty", { username: "" }, "username", "Username is required"],
    ["username is too short", { username: "al" }, "username", "Username must be at least 3 characters"],
    ["username is too long", { username: "a".repeat(101) }, "username", "Username must be at most 100 characters"],
    ["name is too long", { name: "a".repeat(101) }, "name", "Name must be at most 100 characters"],
    ["surname is too long", { surname: "a".repeat(101) }, "surname", "Surname must be at most 100 characters"],
    ["password is empty", { password: "", confirmPassword: "" }, "password", "Password is required"],
    ["password is too short", { password: "a".repeat(7), confirmPassword: "a".repeat(7) }, "password", "Password must be at least 8 characters"],
    ["password is too long", { password: "a".repeat(256), confirmPassword: "a".repeat(256) }, "password", "Password must be at most 255 characters"],
    ["confirm password is empty", { confirmPassword: "" }, "confirmPassword", "Please confirm your password"],
    ["passwords differ", { confirmPassword: "password124" }, "confirmPassword", "Passwords do not match"],
  ])("rejects when %s", (_case, override, field, message) => {
    expect(firstErrorFor({ ...valid, ...override }, field)).toBe(message);
  });
});

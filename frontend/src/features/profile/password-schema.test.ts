import { describe, expect, it } from "vitest";

import {
  passwordSchema,
  type PasswordFormValues,
} from "@/features/profile/password-schema";

// Limits are written out (not read from the schema's constants) because they
// document the backend contract in ModifyPasswordRequestDTO.java.

const valid: PasswordFormValues = {
  currentPassword: "password123",
  newPassword: "new-password-123",
};

/** First message for a field, i.e. the one the form shows under it. */
function firstErrorFor(
  values: PasswordFormValues,
  field: keyof PasswordFormValues,
): string | undefined {
  const result = passwordSchema.safeParse(values);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
}

describe("passwordSchema", () => {
  it("accepts a valid change", () => {
    expect(passwordSchema.safeParse(valid).success).toBe(true);
  });

  it("keeps passwords exactly as typed", () => {
    const values = { currentPassword: " password123 ", newPassword: " new-password " };

    expect(passwordSchema.parse(values)).toStrictEqual(values);
  });

  // Like login: a short current password is for the backend to call wrong.
  it("only checks that the current password is there", () => {
    expect(passwordSchema.safeParse({ ...valid, currentPassword: "short" }).success).toBe(true);
  });

  it.each<[string, Partial<PasswordFormValues>]>([
    ["the shortest new password", { newPassword: "a".repeat(8) }],
    ["the longest new password", { newPassword: "a".repeat(255) }],
  ])("accepts %s", (_case, change) => {
    expect(passwordSchema.safeParse({ ...valid, ...change }).success).toBe(true);
  });

  it.each<[string, Partial<PasswordFormValues>, keyof PasswordFormValues, string]>([
    ["an empty current password", { currentPassword: "" }, "currentPassword", "Current password is required"],
    ["an empty new password", { newPassword: "" }, "newPassword", "New password is required"],
    ["a short new password", { newPassword: "a".repeat(7) }, "newPassword", "New password must be at least 8 characters"],
    ["a long new password", { newPassword: "a".repeat(256) }, "newPassword", "New password must be at most 255 characters"],
    ["the same password again", { newPassword: "password123" }, "newPassword", "Your new password must be different from the current one."],
  ])("rejects %s", (_case, change, field, message) => {
    expect(firstErrorFor({ ...valid, ...change }, field)).toBe(message);
  });
});

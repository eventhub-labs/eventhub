import { describe, expect, it } from "vitest";

import {
  profileSchema,
  type ProfileFormValues,
} from "@/features/profile/profile-schema";

// Limits are written out (not read from the schema's constants) because they
// document the backend contract in ModifyProfileRequestDTO.java: changing a
// limit on one side only should fail here.

const valid: ProfileFormValues = {
  name: "",
  surname: "",
  username: "alex",
  email: "alex@example.com",
  phone: "",
  aboutMe: "",
};

/** First message for a field, i.e. the one the form shows under it. */
function firstErrorFor(
  values: ProfileFormValues,
  field: keyof ProfileFormValues,
): string | undefined {
  const result = profileSchema.safeParse(values);
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
}

describe("profileSchema", () => {
  it("accepts valid input with the optional fields left blank", () => {
    expect(profileSchema.safeParse(valid).success).toBe(true);
  });

  it("trims every field", () => {
    const parsed = profileSchema.parse({
      name: " Alex ",
      surname: " Smith ",
      username: " alex ",
      email: "  alex@example.com ",
      phone: " +48123456789 ",
      aboutMe: "\n**Hi** \n",
    });

    expect(parsed).toStrictEqual({
      name: "Alex",
      surname: "Smith",
      username: "alex",
      email: "alex@example.com",
      phone: "+48123456789",
      aboutMe: "**Hi**",
    });
  });

  it.each<[string, Partial<ProfileFormValues>]>([
    ["the shortest username", { username: "abc" }],
    ["the longest username", { username: "a".repeat(100) }],
    ["the longest name and surname", { name: "a".repeat(100), surname: "a".repeat(100) }],
    ["the shortest phone", { phone: "+12345678" }],
    ["the longest phone", { phone: "+123456789012345" }],
    ["the longest About you", { aboutMe: "a".repeat(1000) }],
  ])("accepts %s", (_case, change) => {
    expect(profileSchema.safeParse({ ...valid, ...change }).success).toBe(true);
  });

  it.each<[string, Partial<ProfileFormValues>, keyof ProfileFormValues, string]>([
    ["an empty email", { email: "  " }, "email", "Email is required"],
    ["a malformed email", { email: "alex@" }, "email", "Enter a valid email address"],
    ["an empty username", { username: " " }, "username", "Username is required"],
    ["a short username", { username: "ab" }, "username", "Username must be at least 3 characters"],
    ["a long username", { username: "a".repeat(101) }, "username", "Username must be at most 100 characters"],
    ["a long name", { name: "a".repeat(101) }, "name", "First name must be at most 100 characters"],
    ["a long surname", { surname: "a".repeat(101) }, "surname", "Surname must be at most 100 characters"],
    ["a phone without +", { phone: "48123456789" }, "phone", "Start with + and the country code, digits only, e.g. +48123456789"],
    ["a phone with spaces", { phone: "+48 123 456 789" }, "phone", "Start with + and the country code, digits only, e.g. +48123456789"],
    ["a phone starting with +0", { phone: "+0123456789" }, "phone", "Start with + and the country code, digits only, e.g. +48123456789"],
    ["a short phone", { phone: "+1234567" }, "phone", "Start with + and the country code, digits only, e.g. +48123456789"],
    ["a long phone", { phone: "+1234567890123456" }, "phone", "Start with + and the country code, digits only, e.g. +48123456789"],
    ["a long About you", { aboutMe: "a".repeat(1001) }, "aboutMe", "About you must be at most 1000 characters"],
  ])("rejects %s", (_case, change, field, message) => {
    expect(firstErrorFor({ ...valid, ...change }, field)).toBe(message);
  });
});

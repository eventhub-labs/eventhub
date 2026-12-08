import { describe, expect, it } from "vitest";

import { formatPhone, formatPhoneInput, toPhoneValue } from "@/lib/phone-format";

describe("formatPhone", () => {
  it.each([
    ["48512345678", "+48 512 345 678"],
    ["+12133734253", "+1 213 373 4253"],
    ["+380441234567", "+380 44 123 4567"],
  ])("groups %s by its country's rules", (typed, shown) => {
    expect(formatPhone(typed)).toBe(shown);
  });

  it("groups a number that is still being typed", () => {
    expect(formatPhone("+48512")).toBe("+48 512");
  });

  it("drops everything that isn't a digit", () => {
    expect(formatPhone("+1 (213) 373-4253 ext")).toBe("+1 213 373 4253");
  });

  it("stops at 15 digits", () => {
    expect(toPhoneValue(formatPhone("+1234567890123456789"))).toBe("+123456789012345");
  });

  it("keeps a lone + and empties a field without digits", () => {
    expect(formatPhone("+")).toBe("+");
    expect(formatPhone("abc")).toBe("");
    expect(formatPhone("")).toBe("");
  });
});

describe("toPhoneValue", () => {
  it("removes the grouping for the backend", () => {
    expect(toPhoneValue("+48 512 345 678")).toBe("+48512345678");
  });

  it("is empty without digits", () => {
    expect(toPhoneValue("+")).toBe("");
    expect(toPhoneValue("")).toBe("");
  });
});

describe("formatPhoneInput", () => {
  // "|" marks the cursor; the helper splits it out so the cases read like the field.
  function type(withCursor: string) {
    const cursor = withCursor.indexOf("|");
    const result = formatPhoneInput(withCursor.replace("|", ""), cursor);
    return `${result.value.slice(0, result.cursor)}|${result.value.slice(result.cursor)}`;
  }

  // Each "before" is the field right after the browser applied the edit.
  it.each([
    ["typing at the end", "+48 512 3|", "+48 512 3|"],
    ["typing the first digit", "4|", "+4|"],
    ["typing in the middle (9 after 51)", "+48 519|2 345 67", "+48 519| 234 567"],
    ["deleting in the middle (2 removed)", "+48 51| 345 678", "+48 51|3 456 78"],
    ["deleting a space: it comes back, the cursor moves past it", "+48 512|345 678", "+48 512| 345 678"],
    ["pasting a number with brackets and dashes", "+48 (512) 345-678|", "+48 512 345 678|"],
    ["the cursor before the +", "|+48 512", "+|48 512"],
  ])("keeps the cursor after the same digit: %s", (_case, before, after) => {
    expect(type(before)).toBe(after);
  });
});

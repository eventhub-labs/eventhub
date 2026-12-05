import { describe, expect, it } from "vitest";

import { getInitials } from "@/features/dashboard/user-initials";

describe("getInitials", () => {
  it("uses name and surname", () => {
    expect(getInitials({ name: "Anna", surname: "Brown", username: "zed" })).toBe("AB");
  });

  it("uses the name alone when there is no surname", () => {
    expect(getInitials({ name: "Anna", surname: null, username: "zed" })).toBe("A");
  });

  it("uses the surname alone when there is no name", () => {
    expect(getInitials({ name: null, surname: "Brown", username: "zed" })).toBe("B");
  });

  it("falls back to the username", () => {
    expect(getInitials({ name: null, surname: null, username: "zed" })).toBe("Z");
  });

  // The backend may hand back empty strings rather than null.
  it("treats blank names as missing", () => {
    expect(getInitials({ name: "  ", surname: "", username: "zed" })).toBe("Z");
  });

  it("ignores surrounding whitespace", () => {
    expect(getInitials({ name: " anna", surname: " brown ", username: "zed" })).toBe("AB");
  });

  it("keeps a character outside the BMP whole", () => {
    expect(getInitials({ name: "𝒜nna", surname: null, username: "zed" })).toBe("𝒜");
  });
});

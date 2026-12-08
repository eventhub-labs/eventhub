import { describe, expect, it } from "vitest";

import { formatMemberSince } from "@/features/profile/member-since";

// Dates sit mid-month, so the result doesn't depend on the time zone the tests run in.
describe("formatMemberSince", () => {
  it("shows the month and year", () => {
    expect(formatMemberSince("2026-03-15T12:00:00Z")).toBe("March 2026");
  });

  it("reads the backend's microseconds", () => {
    expect(formatMemberSince("2026-12-15T19:28:01.738927Z")).toBe("December 2026");
  });

  it("reads a timestamp with milliseconds or none", () => {
    expect(formatMemberSince("2025-07-14T08:00:00.123Z")).toBe("July 2025");
    expect(formatMemberSince("2025-07-14T08:00:00Z")).toBe("July 2025");
  });

  it("returns null for something that isn't a date", () => {
    expect(formatMemberSince("yesterday")).toBeNull();
    expect(formatMemberSince("")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import { getLoginNotice, loginPath } from "@/features/auth/login-reason";

describe("loginPath", () => {
  it("adds the reason as a query parameter", () => {
    expect(loginPath("session-ended")).toBe("/login?reason=session-ended");
  });

  it("is the plain login page without a reason", () => {
    expect(loginPath()).toBe("/login");
  });
});

describe("getLoginNotice", () => {
  it.each([
    ["session-ended", "Your session has ended. Please log in again."],
    ["login-required", "Please log in to continue."],
  ])("explains %s", (reason, notice) => {
    expect(getLoginNotice(reason)).toBe(notice);
  });

  // The URL is user-editable; object built-ins must not count as reasons.
  it.each<string | null>([null, "", "unknown", "toString", "constructor"])(
    "shows nothing for %s",
    (reason) => {
      expect(getLoginNotice(reason)).toBeUndefined();
    },
  );

  it("reads back what loginPath writes", () => {
    const url = new URL(loginPath("login-required"), "http://app.test");

    expect(getLoginNotice(url.searchParams.get("reason"))).toBe(
      "Please log in to continue.",
    );
  });
});

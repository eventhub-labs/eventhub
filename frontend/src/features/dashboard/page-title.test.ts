import { describe, expect, it } from "vitest";

import { findPageTitle } from "@/features/dashboard/page-title";

describe("findPageTitle", () => {
  it("reads the title from a route handle", () => {
    expect(findPageTitle([{ handle: undefined }, { handle: { title: "Home" } }])).toBe("Home");
  });

  it("prefers the deepest route that sets one", () => {
    expect(
      findPageTitle([{ handle: { title: "Events" } }, { handle: { title: "Event details" } }]),
    ).toBe("Event details");
  });

  it("skips deeper routes without a title", () => {
    expect(findPageTitle([{ handle: { title: "Home" } }, { handle: undefined }])).toBe("Home");
  });

  it.each<unknown>([undefined, null, "Home", { title: 1 }, { name: "Home" }])(
    "is null when no handle is a page handle (%o)",
    (handle) => {
      expect(findPageTitle([{ handle }])).toBeNull();
    },
  );
});

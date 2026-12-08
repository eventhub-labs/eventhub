import { afterEach, describe, expect, it } from "vitest";

import { jsonResponse, stubFetch, tokenExpiringAt } from "@/api/test-helpers";
import { profileLoader } from "@/features/profile/profile-loader";
import { clearSession, setSession } from "@/lib/session-store";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

const user: SessionUser = {
  email: "alex@example.com",
  username: "alex",
  name: null,
  surname: null,
  imgUrl: null,
};

const profile: CurrentUserProfile = {
  username: "alex",
  name: null,
  surname: null,
  imgUrl: null,
  phone: null,
  email: "alex@example.com",
  aboutMe: null,
  created_at: "2026-12-08T19:28:01.738927Z",
};

afterEach(() => {
  clearSession();
});

describe("profileLoader", () => {
  // The page mustn't wait for the server; the date streams in afterwards.
  it("returns at once, with the profile still on its way", () => {
    setSession(tokenExpiringAt(2_000_000_000), user);
    stubFetch(jsonResponse(200, profile));

    const data = profileLoader();

    expect(data.profile).toBeInstanceOf(Promise);
  });

  it("resolves to the profile", async () => {
    setSession(tokenExpiringAt(2_000_000_000), user);
    stubFetch(jsonResponse(200, profile));

    await expect(profileLoader().profile).resolves.toStrictEqual(profile);
  });

  it("resolves to null when the server fails, instead of rejecting", async () => {
    setSession(tokenExpiringAt(2_000_000_000), user);
    stubFetch(jsonResponse(500, { code: "INTERNAL_ERROR", message: "Boom" }));

    await expect(profileLoader().profile).resolves.toBeNull();
  });

  it("resolves to null when the backend can't be reached", async () => {
    setSession(tokenExpiringAt(2_000_000_000), user);
    stubFetch(new TypeError("Failed to fetch"));

    await expect(profileLoader().profile).resolves.toBeNull();
  });
});

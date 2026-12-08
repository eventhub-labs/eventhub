import { afterEach, describe, expect, it } from "vitest";

import { jsonResponse, stubFetch, tokenExpiringAt } from "@/api/test-helpers";
import { getCurrentUserProfile } from "@/api/users";
import { clearSession, setSession } from "@/lib/session-store";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

const accessToken = tokenExpiringAt(2_000_000_000);

const user: SessionUser = {
  email: "alex@example.com",
  username: "alex",
  name: "Alex",
  surname: null,
  imgUrl: null,
};

// Shape copied from a real GET /users/me response (FullProfileInfoResponseDTO).
const profile: CurrentUserProfile = {
  username: "alex",
  name: "Alex",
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

describe("getCurrentUserProfile", () => {
  it("gets /users/me with the access token", async () => {
    setSession(accessToken, user);
    const fetchMock = stubFetch(jsonResponse(200, profile));

    await getCurrentUserProfile();

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/users/me");
    expect(init?.method).toBe("GET");
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
  });

  it("returns the profile as the backend sends it", async () => {
    setSession(accessToken, user);
    stubFetch(jsonResponse(200, profile));

    await expect(getCurrentUserProfile()).resolves.toStrictEqual(profile);
  });
});

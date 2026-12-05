import { beforeEach, describe, expect, it, vi } from "vitest";

import { jsonResponse, stubFetch, tokenExpiringAt } from "@/api/test-helpers";
import type { RefreshResponse } from "@/types/auth";

// The loaders remember the server's answer in module state, so every test gets
// fresh copies of the modules (and with them an empty session store).
let loaders: typeof import("@/features/auth/optional-session");
let store: typeof import("@/lib/session-store");

beforeEach(async () => {
  vi.resetModules();
  loaders = await import("@/features/auth/optional-session");
  store = await import("@/lib/session-store");
});

const accessToken = tokenExpiringAt(2_000_000_000);

// Shape copied from RefreshResponseDTO.
const refreshed: RefreshResponse = {
  email: "alex@example.com",
  username: "alex",
  name: "Alex",
  surname: null,
  imgUrl: null,
  accessToken,
};

const noValidCookie = () =>
  jsonResponse(401, { code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token" });

/** Where the loader redirected to, or null if it let the page render. */
async function redirectTarget(loader: Promise<unknown>): Promise<string | null> {
  try {
    await loader;
    return null;
  } catch (thrown) {
    if (thrown instanceof Response) return thrown.headers.get("Location");
    throw thrown;
  }
}

describe("redirectIfSignedIn", () => {
  it("sends a user signed in on this page to the dashboard without asking the server", async () => {
    const fetchMock = stubFetch();
    store.setSession(accessToken, {
      email: "alex@example.com",
      username: "alex",
      name: null,
      surname: null,
      imgUrl: null,
    });

    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBe("/dashboard");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("restores the session from the refresh cookie after a reload and sends the user to the dashboard", async () => {
    stubFetch(jsonResponse(200, refreshed));

    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBe("/dashboard");
    expect(store.getSession()?.user.username).toBe("alex");
  });

  it("shows the page when there is no valid refresh cookie, and doesn't ask again", async () => {
    const fetchMock = stubFetch(noValidCookie());

    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBeNull();
    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(store.getSession()).toBeNull();
  });

  it.each<[string, Response | Error]>([
    ["the backend can't be reached", new TypeError("Failed to fetch")],
    ["the backend fails", jsonResponse(500, { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." })],
  ])("shows the page when %s, and asks again next time", async (_case, failure) => {
    const fetchMock = stubFetch(failure, noValidCookie());

    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBeNull();
    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("restoreOptionalSession", () => {
  it("restores the session from the refresh cookie without redirecting", async () => {
    stubFetch(jsonResponse(200, refreshed));

    await expect(loaders.restoreOptionalSession()).resolves.toBeNull();
    expect(store.getSession()?.user.username).toBe("alex");
  });

  it("trusts memory after the server has answered: no new request once the user logs out", async () => {
    const fetchMock = stubFetch(jsonResponse(200, refreshed));
    await loaders.restoreOptionalSession();

    store.clearSession();

    expect(await redirectTarget(loaders.redirectIfSignedIn())).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

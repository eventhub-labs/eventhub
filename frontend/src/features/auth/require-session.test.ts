import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  jsonResponse,
  redirectTarget,
  stubFetch,
  stubLocalStorage,
  tokenExpiringAt,
} from "@/api/test-helpers";
import type { RefreshResponse, SessionUser } from "@/types/auth";

// Fresh modules per test: the session store and refresh client keep module state.
let loader: typeof import("@/features/auth/require-session");
let store: typeof import("@/lib/session-store");
let hint: typeof import("@/lib/session-hint");

beforeEach(async () => {
  vi.resetModules();
  loader = await import("@/features/auth/require-session");
  store = await import("@/lib/session-store");
  hint = await import("@/lib/session-hint");
});

const accessToken = tokenExpiringAt(2_000_000_000);

const user: SessionUser = {
  email: "alex@example.com",
  username: "alex",
  name: "Alex",
  surname: null,
  imgUrl: null,
};

// Shape copied from RefreshResponseDTO.
const refreshed: RefreshResponse = { ...user, accessToken };

// The backend answers a missing, expired and revoked cookie alike (SessionService).
const rejected = () =>
  jsonResponse(401, { code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token" });

describe("requireSession", () => {
  it("lets a user signed in on this page through without asking the server", async () => {
    const fetchMock = stubFetch();
    store.setSession(accessToken, user);

    expect(await redirectTarget(loader.requireSession())).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("restores the session from the refresh cookie after a reload", async () => {
    stubFetch(jsonResponse(200, refreshed));

    expect(await redirectTarget(loader.requireSession())).toBeNull();
    expect(store.getSession()?.user.username).toBe("alex");
  });

  it("says the session has ended when this browser was signed in", async () => {
    stubLocalStorage();
    hint.rememberSignedIn();
    stubFetch(rejected());

    expect(await redirectTarget(loader.requireSession())).toBe(
      "/login?reason=session-ended",
    );
  });

  it("asks to log in when this browser wasn't signed in (or logged out)", async () => {
    stubLocalStorage();
    stubFetch(rejected());

    expect(await redirectTarget(loader.requireSession())).toBe(
      "/login?reason=login-required",
    );
  });

  it("says the session has ended only once", async () => {
    stubLocalStorage();
    hint.rememberSignedIn();
    stubFetch(rejected(), rejected());

    await redirectTarget(loader.requireSession());

    expect(await redirectTarget(loader.requireSession())).toBe(
      "/login?reason=login-required",
    );
  });

  it.each<[string, Response | Error]>([
    ["the backend can't be reached", new TypeError("Failed to fetch")],
    ["the backend fails", jsonResponse(500, { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." })],
  ])("gives no reason when %s, and keeps the marker", async (_case, failure) => {
    stubLocalStorage();
    hint.rememberSignedIn();
    stubFetch(failure);

    expect(await redirectTarget(loader.requireSession())).toBe("/login");
    expect(hint.wasSignedIn()).toBe(true);
  });
});

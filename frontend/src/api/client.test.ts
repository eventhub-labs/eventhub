import { afterEach, describe, expect, it } from "vitest";

import { apiRequest } from "@/api/client";
import { ApiError } from "@/api/http";
import { jsonResponse, stubFetch, tokenExpiringAt } from "@/api/test-helpers";
import {
  clearSession,
  getSession,
  getSessionEndReason,
  setSession,
} from "@/lib/session-store";
import type { SessionUser } from "@/types/auth";

const user: SessionUser = {
  email: "alex@example.com",
  username: "alex",
  name: null,
  surname: null,
  imgUrl: null,
};

const refreshRejected = () =>
  jsonResponse(401, { code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token" });

afterEach(() => {
  clearSession();
});

// ProtectedLayout explains only sessions ended this way ("rejected"), never a logout.
describe("apiRequest when the server ends the session", () => {
  it("ends it as rejected when the token is refused and so is the refresh (revoked elsewhere)", async () => {
    setSession(tokenExpiringAt(2_000_000_000), user);
    stubFetch(
      jsonResponse(401, { code: "INVALID_ACCESS_TOKEN", message: "Invalid access token" }),
      refreshRejected(),
    );

    await expect(apiRequest("/users/me")).rejects.toBeInstanceOf(ApiError);
    expect(getSession()).toBeNull();
    expect(getSessionEndReason()).toBe("rejected");
  });

  it("ends it as rejected when an expired token can't be refreshed", async () => {
    setSession(tokenExpiringAt(1), user);
    stubFetch(refreshRejected());

    await expect(apiRequest("/users/me")).rejects.toBeInstanceOf(ApiError);
    expect(getSession()).toBeNull();
    expect(getSessionEndReason()).toBe("rejected");
  });
});

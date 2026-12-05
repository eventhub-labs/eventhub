import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loginUser, logoutUser, registerUser } from "@/api/auth";
import { apiRequest } from "@/api/client";
import { httpRequest, NetworkError } from "@/api/http";
import { getLoginServerErrors } from "@/features/login/login-mappers";
import { getRegisterServerErrors } from "@/features/register/register-mappers";
import { clearSession, getSession } from "@/lib/session-store";
import type { RegisterRequest } from "@/types/auth";

// Runs against the real backend (`pnpm test:integration`). Each run creates its
// own user and deletes it at the end, so runs don't depend on seed data or on
// each other. Tests share that user and run in file order.

const API_URL = import.meta.env.VITE_API_URL;

// Unique per run; the "it" prefix makes a leftover user easy to spot if a run is killed.
const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const user: RegisterRequest = {
  email: `it-${runId}@example.com`,
  username: `it_${runId}`,
  password: "password123",
};
const credentials = { email: user.email, password: user.password };

let userCreated = false;

async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the request to fail, but it succeeded");
}

beforeAll(async () => {
  if (!API_URL) throw new Error("VITE_API_URL is not set; add it to .env");
  try {
    // Any HTTP answer proves the backend is up; without a cookie this one is a 401.
    await httpRequest("/auth/refresh", { method: "POST" });
  } catch (error) {
    if (error instanceof NetworkError) {
      throw new Error(
        `Backend not reachable at ${API_URL}; start it with \`docker compose up -d\``,
        { cause: error },
      );
    }
  }
});

afterAll(async () => {
  if (!userCreated) return;
  try {
    // Fresh token: the logout test revoked the earlier session.
    await loginUser(credentials);
    await apiRequest<void>("/users/me", {
      method: "DELETE",
      body: { password: user.password },
    });
    // Proves the account is really gone, not just that the request returned 204.
    const loginAfterDelete = await rejectionOf(loginUser(credentials));
    expect(loginAfterDelete).toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
  } catch (error) {
    throw new Error(`Couldn't delete test user ${user.email}; remove it by hand`, {
      cause: error,
    });
  } finally {
    clearSession();
  }
});

describe("auth against the real backend", () => {
  it("registers a new user and starts a session", async () => {
    const session = await registerUser(user);
    userCreated = true;

    expect(session.user).toStrictEqual({
      email: user.email,
      username: user.username,
      name: null,
      surname: null,
      imgUrl: null,
    });
    // A real token: its expiry must be readable and in the future.
    expect(session.accessTokenExpiresAt).toBeGreaterThan(Date.now());
    expect(getSession()).toBe(session);
  });

  // These two guard the message-based field mapping (AuthService.register) against wording changes.
  it("shows a second sign-up with the same email under the email field", async () => {
    const error = await rejectionOf(
      registerUser({ ...user, username: `${user.username}_2` }),
    );

    expect(getRegisterServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["email", "Email already taken"]],
    });
  });

  it("shows a second sign-up with the same username under the username field", async () => {
    const error = await rejectionOf(
      registerUser({ ...user, email: `it-${runId}-2@example.com` }),
    );

    expect(getRegisterServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["username", "Username already taken"]],
    });
  });

  it("logs in with the new account", async () => {
    const session = await loginUser(credentials);

    expect(session.user).toStrictEqual({
      email: user.email,
      username: user.username,
      name: null,
      surname: null,
      imgUrl: null,
    });
    expect(session.accessTokenExpiresAt).toBeGreaterThan(Date.now());
  });

  it("reports a wrong password as wrong credentials", async () => {
    const error = await rejectionOf(
      loginUser({ email: user.email, password: "wrong-password" }),
    );

    expect(getLoginServerErrors(error)).toStrictEqual({
      kind: "wrong-credentials",
      message: "Wrong email or password.",
    });
  });

  it("logs out and ends the session on the server", async () => {
    const { accessToken } = await loginUser(credentials);

    await logoutUser();

    expect(getSession()).toBeNull();
    // The old token is dead on the server too, not just forgotten in memory.
    const error = await rejectionOf(httpRequest("/users/me", { accessToken }));
    expect(error).toMatchObject({ status: 401, code: "INVALID_ACCESS_TOKEN" });
  });
});

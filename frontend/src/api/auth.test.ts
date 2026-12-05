import { afterEach, describe, expect, it, vi } from "vitest";

import { loginUser, logoutUser, registerUser } from "@/api/auth";
import { ApiError, NetworkError } from "@/api/http";
import { clearSession, getSession, setSession } from "@/lib/session-store";
import type {
  LoginRequest,
  LoginResponse,
  RefreshResponse,
  RegisterRequest,
  RegisterResponse,
  SessionUser,
} from "@/types/auth";

const EXPIRES_AT_SECONDS = 2_000_000_000;
const accessToken = tokenExpiringAt(EXPIRES_AT_SECONDS);

const request: RegisterRequest = {
  email: "alex@example.com",
  username: "alex",
  name: "Alex",
  password: "password123",
};

// Shape copied from a real POST /auth/register response (RegisterResponseDTO).
const created: RegisterResponse = {
  email: "alex@example.com",
  username: "alex",
  name: "Alex",
  surname: null,
  phone: null,
  accessToken,
};

// The client only reads `exp` from the token payload; header and signature are placeholders.
function tokenExpiringAt(epochSeconds: number): string {
  return `header.${toBase64Url(JSON.stringify({ exp: epochSeconds }))}.signature`;
}

function toBase64Url(text: string): string {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Replaces global fetch for one test; each call gets the next result in order
 * (vite.config.ts restores the real fetch via unstubGlobals).
 */
function stubFetch(...results: (Response | Error)[]) {
  let calls = 0;
  const fetchMock = vi.fn<typeof fetch>(() => {
    const result = results[calls++];
    if (result === undefined) {
      return Promise.reject(new Error(`Unexpected fetch call #${calls}`));
    }
    return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  clearSession();
});

describe("loginUser", () => {
  const credentials: LoginRequest = {
    email: "alex@example.com",
    password: "password123",
  };

  // Shape copied from a real POST /auth/login response (LoginResponseDTO).
  const loggedIn: LoginResponse = {
    email: "alex@example.com",
    username: "alex",
    name: "Alex",
    surname: "Martin",
    imgUrl: "avatar.png",
    accessToken,
  };

  it("posts the credentials as JSON with cookies enabled and no access token", async () => {
    const fetchMock = stubFetch(jsonResponse(200, loggedIn));

    await loginUser(credentials);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/auth/login");
    expect(init?.method).toBe("POST");
    // Without this the browser drops the httpOnly refresh cookie from the response.
    expect(init?.credentials).toBe("include");
    expect(JSON.parse(String(init?.body))).toStrictEqual(credentials);
    const headers = new Headers(init?.headers);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.has("Authorization")).toBe(false);
  });

  it("stores the session from the response and returns it", async () => {
    stubFetch(jsonResponse(200, loggedIn));

    const session = await loginUser(credentials);

    expect(session).toStrictEqual({
      accessToken,
      accessTokenExpiresAt: EXPIRES_AT_SECONDS * 1000,
      user: {
        email: "alex@example.com",
        username: "alex",
        name: "Alex",
        surname: "Martin",
        imgUrl: "avatar.png",
      },
    });
    expect(getSession()).toBe(session);
  });

  it("rejects with the backend error for wrong credentials and stores no session", async () => {
    stubFetch(jsonResponse(401, { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }));

    const result = loginUser(credentials);

    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
    expect(getSession()).toBeNull();
  });

  it("rejects with NetworkError when the server can't be reached", async () => {
    stubFetch(new TypeError("Failed to fetch"));

    await expect(loginUser(credentials)).rejects.toBeInstanceOf(NetworkError);
    expect(getSession()).toBeNull();
  });
});

describe("registerUser", () => {
  it("posts the form data as JSON with cookies enabled and no access token", async () => {
    const fetchMock = stubFetch(jsonResponse(201, created));

    await registerUser(request);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/auth/register");
    expect(init?.method).toBe("POST");
    // Without this the browser drops the httpOnly refresh cookie from the response.
    expect(init?.credentials).toBe("include");
    expect(JSON.parse(String(init?.body))).toStrictEqual(request);
    const headers = new Headers(init?.headers);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.has("Authorization")).toBe(false);
  });

  it("stores the session from the response and returns it", async () => {
    stubFetch(jsonResponse(201, created));

    const session = await registerUser(request);

    expect(session).toStrictEqual({
      accessToken,
      accessTokenExpiresAt: EXPIRES_AT_SECONDS * 1000,
      user: {
        email: "alex@example.com",
        username: "alex",
        name: "Alex",
        surname: null,
        imgUrl: null,
      },
    });
    expect(getSession()).toBe(session);
  });

  it("rejects with the backend error when the email is taken", async () => {
    stubFetch(jsonResponse(409, { code: "USER_ALREADY_EXISTS", message: "Email already taken" }));

    const result = registerUser(request);

    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({
      status: 409,
      code: "USER_ALREADY_EXISTS",
      message: "Email already taken",
    });
    expect(getSession()).toBeNull();
  });

  it("rejects with field errors when backend validation fails", async () => {
    stubFetch(
      jsonResponse(400, {
        code: "VALIDATION_ERROR",
        errors: { username: "size must be between 3 and 100" },
      }),
    );

    const result = registerUser(request);

    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      fieldErrors: { username: "size must be between 3 and 100" },
    });
    expect(getSession()).toBeNull();
  });

  it("rejects with an error without a code when the error body isn't JSON", async () => {
    stubFetch(
      new Response("<html>Bad Gateway</html>", {
        status: 502,
        headers: { "Content-Type": "text/html" },
      }),
    );

    const result = registerUser(request);

    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({
      status: 502,
      code: null,
      message: "Request failed with status 502",
    });
    expect(getSession()).toBeNull();
  });

  it("rejects with NetworkError when the server can't be reached", async () => {
    const cause = new TypeError("Failed to fetch");
    stubFetch(cause);

    const result = registerUser(request);

    await expect(result).rejects.toBeInstanceOf(NetworkError);
    await expect(result).rejects.toMatchObject({ cause });
    expect(getSession()).toBeNull();
  });

  // Placeholder: the tests above fake the backend, so no user is ever created.
  // A test against the running backend would leave a user behind until the
  // backend can delete accounts again.
  it.todo(
    "registers a real user on the running backend and deletes it afterwards (needs DELETE /users/me, commented out in UserController.java)",
  );
});

describe("logoutUser", () => {
  const user: SessionUser = {
    email: "alex@example.com",
    username: "alex",
    name: "Alex",
    surname: null,
    imgUrl: null,
  };

  // Shape of a POST /auth/refresh response (RefreshResponseDTO).
  const refreshed: RefreshResponse = { ...user, accessToken };

  const noContent = () => new Response(null, { status: 204 });

  it("ends the session on the server with the access token, then clears it in memory", async () => {
    setSession(accessToken, user);
    const fetchMock = stubFetch(noContent());

    await logoutUser();

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/auth/logout");
    expect(init?.method).toBe("POST");
    // The response clears the refresh cookie, which the browser only applies with credentials.
    expect(init?.credentials).toBe("include");
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
    expect(getSession()).toBeNull();
  });

  it("refreshes an expired access token before logging out", async () => {
    setSession(tokenExpiringAt(1_000_000_000), user);
    const fetchMock = stubFetch(jsonResponse(200, refreshed), noContent());

    await logoutUser();

    expect(fetchMock.mock.calls.map(([url]) => url)).toStrictEqual([
      "http://api.test/auth/refresh",
      "http://api.test/auth/logout",
    ]);
    const [, logoutInit] = fetchMock.mock.calls[1];
    expect(new Headers(logoutInit?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
    expect(getSession()).toBeNull();
  });

  it.each<[string, () => Response[]]>([
    [
      "the session was revoked elsewhere",
      () => [
        jsonResponse(401, { code: "INVALID_ACCESS_TOKEN", message: "The access token is invalid, expired, or its session is inactive." }),
        jsonResponse(401, { code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token" }),
      ],
    ],
    [
      "the session no longer exists",
      () => [jsonResponse(404, { code: "SESSION_NOT_FOUND", message: "Session does not exist" })],
    ],
  ])("counts it as logged out when %s", async (_case, responses) => {
    setSession(accessToken, user);
    stubFetch(...responses());

    await expect(logoutUser()).resolves.toBeUndefined();
    expect(getSession()).toBeNull();
  });

  it.each<[string, () => Response | Error, typeof NetworkError | typeof ApiError]>([
    ["the server can't be reached", () => new TypeError("Failed to fetch"), NetworkError],
    [
      "the server fails",
      () => jsonResponse(500, { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." }),
      ApiError,
    ],
  ])("keeps the session and rejects when %s", async (_case, result, errorType) => {
    setSession(accessToken, user);
    stubFetch(result());

    await expect(logoutUser()).rejects.toBeInstanceOf(errorType);
    // The refresh cookie is still valid on the server, so the user stays signed in.
    expect(getSession()?.accessToken).toBe(accessToken);
  });
});

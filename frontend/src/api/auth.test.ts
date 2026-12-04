import { afterEach, describe, expect, it, vi } from "vitest";

import { registerUser } from "@/api/auth";
import { ApiError, NetworkError } from "@/api/http";
import { clearSession, getSession } from "@/lib/session-store";
import type { RegisterRequest, RegisterResponse } from "@/types/auth";

// The client only reads `exp` from the token payload; header and signature are placeholders.
const EXPIRES_AT_SECONDS = 2_000_000_000;
const accessToken = `header.${toBase64Url(JSON.stringify({ exp: EXPIRES_AT_SECONDS }))}.signature`;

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

function toBase64Url(text: string): string {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Replaces global fetch for one test (vite.config.ts restores it via unstubGlobals). */
function stubFetch(result: Response | Error) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  clearSession();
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

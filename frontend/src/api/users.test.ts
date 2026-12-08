import { afterEach, describe, expect, it } from "vitest";

import { jsonResponse, stubFetch, tokenExpiringAt } from "@/api/test-helpers";
import {
  changeCurrentUserPassword,
  deleteCurrentUserPhoto,
  getCurrentUserPhoto,
  getCurrentUserProfile,
  updateCurrentUserProfile,
  uploadCurrentUserPhoto,
} from "@/api/users";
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

describe("updateCurrentUserProfile", () => {
  it("patches /users/me with the changes as JSON and the access token", async () => {
    setSession(accessToken, user);
    const fetchMock = stubFetch(jsonResponse(200, { ...profile, surname: "Smith" }));

    await updateCurrentUserProfile({ surname: "Smith" });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/users/me");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toStrictEqual({ surname: "Smith" });
    const headers = new Headers(init?.headers);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Authorization")).toBe(`Bearer ${accessToken}`);
  });

  it("returns the updated profile", async () => {
    setSession(accessToken, user);
    stubFetch(jsonResponse(200, { ...profile, surname: "Smith" }));

    await expect(updateCurrentUserProfile({ surname: "Smith" })).resolves.toStrictEqual({
      ...profile,
      surname: "Smith",
    });
  });
});

describe("uploadCurrentUserPhoto", () => {
  it("patches /users/me/img with the file in the field the backend reads", async () => {
    setSession(accessToken, user);
    const fetchMock = stubFetch(new Response(null, { status: 204 }));
    const file = new File(["photo"], "me.png", { type: "image/png" });

    await uploadCurrentUserPhoto(file);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/users/me/img");
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBeInstanceOf(FormData);
    expect((init?.body as FormData).get("file")).toBe(file);
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
  });
});

describe("getCurrentUserPhoto", () => {
  it("gets /users/me/img with the access token and returns the bytes", async () => {
    setSession(accessToken, user);
    // The backend labels the photo application/json; the bytes are what matter.
    const fetchMock = stubFetch(
      new Response(new Uint8Array([137, 80, 78, 71]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const photo = await getCurrentUserPhoto();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/users/me/img");
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
    expect(new Uint8Array(await photo.arrayBuffer())).toStrictEqual(
      new Uint8Array([137, 80, 78, 71]),
    );
  });
});

describe("deleteCurrentUserPhoto", () => {
  it("deletes /users/me/img with the access token and no body", async () => {
    setSession(accessToken, user);
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(deleteCurrentUserPhoto()).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/users/me/img");
    expect(init?.method).toBe("DELETE");
    expect(init?.body).toBeUndefined();
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
  });
});

describe("changeCurrentUserPassword", () => {
  it("patches /users/me/password with both passwords as JSON and the access token", async () => {
    setSession(accessToken, user);
    const fetchMock = stubFetch(new Response(null, { status: 204 }));
    const request = { currentPassword: "password123", newPassword: "new-password-123" };

    await expect(changeCurrentUserPassword(request)).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/users/me/password");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toStrictEqual(request);
    expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${accessToken}`);
  });
});

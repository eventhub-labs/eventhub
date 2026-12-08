import { beforeEach, describe, expect, it, vi } from "vitest";

import { jsonResponse, stubFetch, tokenExpiringAt } from "@/api/test-helpers";
import type { SessionUser } from "@/types/auth";

// The stores keep their state in the module, so every test gets fresh copies.
let photos: typeof import("@/lib/user-photo-store");
let session: typeof import("@/lib/session-store");

const user: SessionUser = {
  email: "alex@example.com",
  username: "alex",
  name: null,
  surname: null,
  imgUrl: "first.png",
};

const photoResponse = () => new Response(new Uint8Array([137, 80, 78, 71]), { status: 200 });

beforeEach(async () => {
  vi.resetModules();
  photos = await import("@/lib/user-photo-store");
  session = await import("@/lib/session-store");
  session.setSession(tokenExpiringAt(2_000_000_000), user);
});

describe("user photo store", () => {
  it("downloads a photo once, however many avatars ask for it", async () => {
    const fetchMock = stubFetch(photoResponse());

    photos.loadUserPhoto("first.png");
    photos.loadUserPhoto("first.png");

    await vi.waitFor(() => expect(photos.getUserPhoto("first.png")).toMatch(/^blob:/));
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("has nothing for another imgUrl or none", async () => {
    stubFetch(photoResponse());
    photos.loadUserPhoto("first.png");
    await vi.waitFor(() => expect(photos.getUserPhoto("first.png")).not.toBeNull());

    expect(photos.getUserPhoto("other.png")).toBeNull();
    expect(photos.getUserPhoto(null)).toBeNull();
  });

  it("tells subscribers when the photo arrives", async () => {
    stubFetch(photoResponse());
    const listener = vi.fn();
    photos.subscribeUserPhoto(listener);

    photos.loadUserPhoto("first.png");

    await vi.waitFor(() => expect(photos.getUserPhoto("first.png")).not.toBeNull());
    expect(listener).toHaveBeenCalled();
  });

  it("stays empty without retrying when the photo is missing", async () => {
    const fetchMock = stubFetch(
      jsonResponse(404, { code: "AVATAR_NOT_FOUND", message: "No photo" }),
    );

    photos.loadUserPhoto("first.png");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    photos.loadUserPhoto("first.png");

    expect(photos.getUserPhoto("first.png")).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("shows a just-uploaded file without downloading it, freeing the old one", async () => {
    stubFetch(photoResponse());
    photos.loadUserPhoto("first.png");
    await vi.waitFor(() => expect(photos.getUserPhoto("first.png")).not.toBeNull());
    const oldUrl = photos.getUserPhoto("first.png");
    const revoke = vi.spyOn(URL, "revokeObjectURL");

    photos.setUserPhoto("second.png", new Blob(["new photo"]));

    expect(photos.getUserPhoto("second.png")).toMatch(/^blob:/);
    expect(photos.getUserPhoto("first.png")).toBeNull();
    expect(revoke).toHaveBeenCalledWith(oldUrl);
  });

  it("drops a download that finishes after a newer photo was set", async () => {
    let answer: (response: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => (answer = resolve))));

    photos.loadUserPhoto("first.png");
    photos.setUserPhoto("second.png", new Blob(["new photo"]));
    const shown = photos.getUserPhoto("second.png");
    answer(photoResponse());
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(photos.getUserPhoto("second.png")).toBe(shown);
    expect(photos.getUserPhoto("first.png")).toBeNull();
  });

  it("frees the photo when it's cleared, e.g. after a removal", async () => {
    stubFetch(photoResponse());
    photos.loadUserPhoto("first.png");
    await vi.waitFor(() => expect(photos.getUserPhoto("first.png")).not.toBeNull());
    const url = photos.getUserPhoto("first.png");
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    const listener = vi.fn();
    photos.subscribeUserPhoto(listener);

    photos.clearUserPhoto();

    expect(photos.getUserPhoto("first.png")).toBeNull();
    expect(revoke).toHaveBeenCalledWith(url);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("doesn't notify when there was nothing to clear", () => {
    const listener = vi.fn();
    photos.subscribeUserPhoto(listener);

    photos.clearUserPhoto();

    expect(listener).not.toHaveBeenCalled();
  });

  it("forgets the photo when the session ends", async () => {
    stubFetch(photoResponse());
    photos.loadUserPhoto("first.png");
    await vi.waitFor(() => expect(photos.getUserPhoto("first.png")).not.toBeNull());

    session.clearSession();

    expect(photos.getUserPhoto("first.png")).toBeNull();
  });
});

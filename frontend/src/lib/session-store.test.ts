import { beforeEach, describe, expect, it, vi } from "vitest";

import { stubLocalStorage, tokenExpiringAt } from "@/api/test-helpers";
import type { SessionUser } from "@/types/auth";

// The store keeps its state in the module, so every test gets a fresh copy.
let store: typeof import("@/lib/session-store");
let hint: typeof import("@/lib/session-hint");

beforeEach(async () => {
  vi.resetModules();
  store = await import("@/lib/session-store");
  hint = await import("@/lib/session-hint");
});

const accessToken = tokenExpiringAt(2_000_000_000);
const user: SessionUser = {
  email: "alex@example.com",
  username: "alex",
  name: null,
  surname: null,
  imgUrl: null,
};

describe("session end reason", () => {
  it("is empty before any session and while signed in", () => {
    expect(store.getSessionEndReason()).toBeNull();

    store.setSession(accessToken, user);

    expect(store.getSessionEndReason()).toBeNull();
  });

  it("records a logout unless told otherwise", () => {
    store.setSession(accessToken, user);

    store.clearSession();

    expect(store.getSessionEndReason()).toBe("logout");
  });

  it("records a session the server rejected", () => {
    store.setSession(accessToken, user);

    store.clearSession("rejected");

    expect(store.getSessionEndReason()).toBe("rejected");
  });

  it("is reset when a new session starts", () => {
    store.setSession(accessToken, user);
    store.clearSession("rejected");

    store.setSession(accessToken, user);

    expect(store.getSessionEndReason()).toBeNull();
  });

  it("stays unchanged, without notifying, when there was no session in memory", () => {
    const listener = vi.fn();
    store.subscribeSession(listener);

    store.clearSession("rejected");

    expect(store.getSessionEndReason()).toBeNull();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("signed-in marker", () => {
  it("is set when a session starts, and holds nothing else", () => {
    const storage = stubLocalStorage();

    store.setSession(accessToken, user);

    expect(hint.wasSignedIn()).toBe(true);
    // Only the marker: no token or user data ever goes to storage.
    expect(storage.length).toBe(1);
    expect(storage.getItem("eventhub.had-session")).toBe("1");
  });

  it.each(["logout", "rejected"] as const)("is removed when the session ends (%s)", (reason) => {
    stubLocalStorage();
    store.setSession(accessToken, user);

    store.clearSession(reason);

    expect(hint.wasSignedIn()).toBe(false);
  });

  it("is removed by a rejected refresh even without a session in memory (after a reload)", () => {
    stubLocalStorage();
    hint.rememberSignedIn();

    store.clearSession("rejected");

    expect(hint.wasSignedIn()).toBe(false);
  });

  it("is skipped without storage", () => {
    // No stub: Node has no localStorage, like a browser with storage disabled.
    expect(() => store.setSession(accessToken, user)).not.toThrow();
    expect(hint.wasSignedIn()).toBe(false);
    expect(() => store.clearSession()).not.toThrow();
  });

  it("is skipped when storage throws", () => {
    const blocked = () => {
      throw new DOMException("Access denied", "SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });

    expect(() => store.setSession(accessToken, user)).not.toThrow();
    expect(hint.wasSignedIn()).toBe(false);
    expect(() => store.clearSession()).not.toThrow();
  });
});

describe("updateSessionUser", () => {
  const renamed: SessionUser = { ...user, username: "alex_new", name: "Alex" };

  it("replaces the user, keeps the token and notifies subscribers", () => {
    const before = store.setSession(accessToken, user);
    const listener = vi.fn();
    store.subscribeSession(listener);

    store.updateSessionUser(renamed);

    expect(store.getSession()).toStrictEqual({ ...before, user: renamed });
    expect(listener).toHaveBeenCalledOnce();
  });

  // A session that ended while a profile save was in flight stays ended.
  it("does nothing without a session", () => {
    const listener = vi.fn();
    store.subscribeSession(listener);

    store.updateSessionUser(renamed);

    expect(store.getSession()).toBeNull();
    expect(listener).not.toHaveBeenCalled();
  });
});

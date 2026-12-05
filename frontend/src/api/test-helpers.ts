import { vi } from "vitest";

// Fakes and helpers for unit tests, which run in Node: no backend, no browser.

// The client only reads `exp` from the token payload; header and signature are placeholders.
export function tokenExpiringAt(epochSeconds: number): string {
  return `header.${toBase64Url(JSON.stringify({ exp: epochSeconds }))}.signature`;
}

function toBase64Url(text: string): string {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Replaces global fetch for one test; each call gets the next result in order
 * (vite.config.ts restores the real fetch via unstubGlobals).
 */
export function stubFetch(...results: (Response | Error)[]) {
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

/** Gives one test an in-memory localStorage (Node has none). */
export function stubLocalStorage(): Storage {
  const items = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, String(value));
    },
  };
  vi.stubGlobal("localStorage", storage);
  return storage;
}

/** Where a route loader redirected to, or null if it let the page render. */
export async function redirectTarget(loader: Promise<unknown>): Promise<string | null> {
  try {
    await loader;
    return null;
  } catch (thrown) {
    if (thrown instanceof Response) return thrown.headers.get("Location");
    throw thrown;
  }
}

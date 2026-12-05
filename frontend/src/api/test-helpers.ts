import { vi } from "vitest";

// Fakes for unit tests that exercise the API layer without a backend.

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

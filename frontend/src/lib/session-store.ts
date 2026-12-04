import type { Session, SessionUser } from "@/types/auth";

// The access token lives only in memory (project.md §7): a reload or new tab
// starts empty and restores the session through the httpOnly refresh cookie.
// A plain module store (not React state) because the API client reads it outside React.

// Refresh a bit early so a request doesn't leave with a token that expires in flight.
const EXPIRY_MARGIN_MS = 30_000;

let current: Session | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getSession(): Session | null {
  return current;
}

export function setSession(accessToken: string, user: SessionUser): Session {
  current = {
    accessToken,
    accessTokenExpiresAt: readTokenExpiry(accessToken),
    user,
  };
  notify();
  return current;
}

export function clearSession() {
  if (current === null) return;
  current = null;
  notify();
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isAccessTokenUsable(session: Session): boolean {
  // Unknown expiry: send it anyway, the 401 → refresh path in the API client covers it.
  if (session.accessTokenExpiresAt === null) return true;
  return session.accessTokenExpiresAt - EXPIRY_MARGIN_MS > Date.now();
}

// Only reads `exp`; the signature is the backend's job, the client just wants to avoid a doomed request.
function readTokenExpiry(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    // atob is forgiving about missing "=" padding, so only the base64url alphabet needs mapping.
    const claims: unknown = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    );
    if (
      typeof claims === "object" &&
      claims !== null &&
      "exp" in claims &&
      typeof claims.exp === "number"
    ) {
      return claims.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

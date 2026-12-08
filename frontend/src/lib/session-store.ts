import { forgetSignedIn, rememberSignedIn } from "@/lib/session-hint";
import type { Session, SessionUser } from "@/types/auth";

// The access token lives only in memory (project.md §7): a reload or new tab
// starts empty and restores the session through the httpOnly refresh cookie.
// A plain module store (not React state) because the API client reads it outside React.

// Refresh a bit early so a request doesn't leave with a token that expires in flight.
const EXPIRY_MARGIN_MS = 30_000;

/** Why the last session ended: the user logged out, or the server rejected a refresh. */
export type SessionEndReason = "logout" | "rejected";

let current: Session | null = null;
let endReason: SessionEndReason | null = null;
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
  endReason = null;
  rememberSignedIn();
  notify();
  return current;
}

/** Replaces the signed-in user's details, e.g. after a profile update; the token stays. */
export function updateSessionUser(user: SessionUser) {
  if (current === null) return;
  current = { ...current, user };
  notify();
}

export function clearSession(reason: SessionEndReason = "logout") {
  // Also without a session in memory (after a reload): a rejected refresh
  // means the marker is stale either way.
  forgetSignedIn();
  if (current === null) return;
  current = null;
  endReason = reason;
  notify();
}

/** Why the session that was in memory ended; null while signed in or before any session. */
export function getSessionEndReason(): SessionEndReason | null {
  return endReason;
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

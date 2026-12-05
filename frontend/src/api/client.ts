import { ApiError, httpRequest, type HttpRequestOptions } from "@/api/http";
import {
  clearSession,
  getSession,
  isAccessTokenUsable,
  setSession,
} from "@/lib/session-store";
import type { RefreshResponse, Session } from "@/types/auth";

type ApiRequestOptions = Omit<HttpRequestOptions, "accessToken">;

// How long to wait before retrying a refresh that lost a race with another tab.
const REFRESH_RACE_RETRY_MS = 1000;

let pendingRefresh: Promise<Session> | null = null;

/**
 * For endpoints that need a signed-in user. Refreshes first when there is no
 * usable token, and refreshes + retries once if the token is rejected anyway
 * (e.g. the session was revoked elsewhere). If the refresh is rejected, the
 * session is cleared and ProtectedLayout sends the user to /login.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const accessToken = await getAccessToken();
  try {
    return await httpRequest<T>(path, { ...options, accessToken });
  } catch (error) {
    if (!isAccessTokenRejection(error)) throw error;
    const session = await refreshSession();
    return httpRequest<T>(path, { ...options, accessToken: session.accessToken });
  }
}

/**
 * Gets a new access token using the httpOnly refresh cookie and stores the session.
 * Callers at the same time share one request: the backend rotates the refresh
 * token on every call, so a second parallel call would be rejected.
 */
export function refreshSession(): Promise<Session> {
  pendingRefresh ??= runRefresh().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

async function getAccessToken(): Promise<string> {
  const session = getSession();
  if (session && isAccessTokenUsable(session)) return session.accessToken;
  return (await refreshSession()).accessToken;
}

// Not every 401 is about the token: a wrong current password also returns 401
// (INVALID_CREDENTIALS), and refreshing would only resend the same request.
// These two codes come from the security layer (ApiSecurityErrorHandler).
function isAccessTokenRejection(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 401 &&
    (error.code === "INVALID_ACCESS_TOKEN" ||
      error.code === "AUTHENTICATION_REQUIRED")
  );
}

async function runRefresh(): Promise<Session> {
  try {
    const response = await postRefresh();
    return setSession(response.accessToken, {
      email: response.email,
      username: response.username,
      name: response.name,
      surname: response.surname,
      imgUrl: response.imgUrl,
    });
  } catch (error) {
    // Only a rejection from the server ends the session. A network or server
    // failure says nothing about the cookie, so the user isn't logged out over it.
    if (error instanceof ApiError && error.status < 500) clearSession("rejected");
    throw error;
  }
}

async function postRefresh(): Promise<RefreshResponse> {
  try {
    return await httpRequest<RefreshResponse>("/auth/refresh", { method: "POST" });
  } catch (error) {
    if (error instanceof ApiError && error.code === "REFRESH_TOKEN_ALREADY_USED") {
      // Another tab rotated the cookie a moment ago (SessionService.refresh).
      // Once its response lands the browser holds the new cookie, so one retry is enough.
      await new Promise((resolve) => setTimeout(resolve, REFRESH_RACE_RETRY_MS));
      return httpRequest<RefreshResponse>("/auth/refresh", { method: "POST" });
    }
    throw error;
  }
}

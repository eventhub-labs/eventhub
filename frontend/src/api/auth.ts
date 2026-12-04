import { ApiError, httpRequest } from "@/api/http";
import { clearSession, setSession } from "@/lib/session-store";
import type {
  RefreshResponse,
  RegisterRequest,
  RegisterResponse,
  Session,
} from "@/types/auth";

// How long to wait before retrying a refresh that lost a race with another tab.
const REFRESH_RACE_RETRY_MS = 1000;

let pendingRefresh: Promise<Session> | null = null;

export async function registerUser(request: RegisterRequest): Promise<Session> {
  const response = await httpRequest<RegisterResponse>("/auth/register", {
    method: "POST",
    body: request,
  });
  return setSession(response.accessToken, {
    email: response.email,
    username: response.username,
    name: response.name,
    surname: response.surname,
    // The register response has no avatar field; a new account doesn't have one yet.
    imgUrl: null,
  });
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
    if (error instanceof ApiError && error.status < 500) clearSession();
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

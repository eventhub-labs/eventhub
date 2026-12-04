import { refreshSession } from "@/api/auth";
import { ApiError, httpRequest, type HttpRequestOptions } from "@/api/http";
import { getSession, isAccessTokenUsable } from "@/lib/session-store";

type ApiRequestOptions = Omit<HttpRequestOptions, "accessToken">;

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

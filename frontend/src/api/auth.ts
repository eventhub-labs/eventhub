import { apiRequest } from "@/api/client";
import { ApiError, httpRequest } from "@/api/http";
import { clearSession, setSession } from "@/lib/session-store";
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  Session,
} from "@/types/auth";

export async function loginUser(request: LoginRequest): Promise<Session> {
  const response = await httpRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: request,
  });
  return setSession(response.accessToken, {
    email: response.email,
    username: response.username,
    name: response.name,
    surname: response.surname,
    imgUrl: response.imgUrl,
  });
}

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
 * Ends the session on the server (which also clears the refresh cookie), then in memory.
 * Throws on network or server failure and keeps the session: the cookie is
 * still valid then, so clearing only locally would be undone by a reload.
 */
export async function logoutUser(): Promise<void> {
  try {
    // apiRequest refreshes an expired token first; the backend only accepts a valid one here.
    await apiRequest<void>("/auth/logout", { method: "POST" });
  } catch (error) {
    // A 4xx means the server has no live session for us any more (revoked,
    // expired, not found), which is the outcome logout wants anyway.
    if (!(error instanceof ApiError && error.status < 500)) throw error;
  }
  clearSession();
}

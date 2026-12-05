import { redirect } from "react-router";

import { refreshSession } from "@/api/client";
import { ApiError } from "@/api/http";
import { getSession } from "@/lib/session-store";

// Once the server has answered on this page load, memory is trusted: logging in
// or out in this tab updates it. Saves a refresh request on every visit to a
// public page. Login in another tab isn't seen until a reload; the protected
// pages still ask the server (requireSession), so they're unaffected.
let serverChecked = false;

/**
 * Restores the session from the refresh cookie if there is one, for pages that
 * work both signed in and out. Never throws and never redirects.
 */
export async function restoreOptionalSession(): Promise<null> {
  if (getSession() || serverChecked) return null;
  try {
    await refreshSession();
    serverChecked = true;
  } catch (error) {
    // No cookie or a revoked session is a definite "signed out". A network or
    // server failure isn't, so the next visit asks again.
    if (error instanceof ApiError && error.status < 500) serverChecked = true;
  }
  return null;
}

/** Loader for /login and /register: a signed-in user has nothing to do there. */
export async function redirectIfSignedIn(): Promise<null> {
  await restoreOptionalSession();
  if (getSession()) throw redirect("/dashboard");
  return null;
}

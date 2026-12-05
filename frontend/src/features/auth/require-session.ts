import { redirect } from "react-router";

import { refreshSession } from "@/api/client";
import { ApiError } from "@/api/http";
import { loginPath } from "@/features/auth/login-reason";
import { wasSignedIn } from "@/lib/session-hint";
import { getSession } from "@/lib/session-store";

// Loader for the protected route branch. Memory is empty after a reload or in
// a new tab, so the refresh cookie decides whether the user is still signed in.
export async function requireSession() {
  if (getSession()) return null;
  // Read before refreshing: a rejected refresh removes the marker.
  const hadSession = wasSignedIn();
  try {
    await refreshSession();
    return null;
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) {
      throw redirect(loginPath(hadSession ? "session-ended" : "login-required"));
    }
    // A network or server failure says nothing about the session, so no
    // reason is given; the login page is still where the user can recover.
    throw redirect("/login");
  }
}

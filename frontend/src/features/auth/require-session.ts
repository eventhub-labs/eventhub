import { redirect } from "react-router";

import { refreshSession } from "@/api/client";
import { getSession } from "@/lib/session-store";

// Loader for the protected route branch. Memory is empty after a reload or in
// a new tab, so the refresh cookie decides whether the user is still signed in.
export async function requireSession() {
  if (getSession()) return null;
  try {
    await refreshSession();
    return null;
  } catch {
    // Any failure (no cookie, revoked session, backend down) means we can't show
    // protected pages; the login page is where the user can recover.
    throw redirect("/login");
  }
}

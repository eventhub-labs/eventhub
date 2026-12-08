import { getCurrentUserProfile } from "@/api/users";

/**
 * Loader for /profile. Doesn't wait for the server: the page opens at once
 * with what the session has, and the parts that need `GET /users/me` fill in
 * when it answers (see MemberSince).
 */
export function profileLoader() {
  return {
    // A failed request resolves to null and the header leaves the date out,
    // so it needs no error screen. A rejected refresh still ends the session
    // inside apiRequest, which sends the user to /login.
    profile: getCurrentUserProfile().catch(() => null),
  };
}

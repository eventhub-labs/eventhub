/** Why the user was sent to the login page; shown there as a short notice. */
export type LoginReason = "session-ended" | "login-required";

const notices: Record<LoginReason, string> = {
  "session-ended": "Your session has ended. Please log in again.",
  "login-required": "Please log in to continue.",
};

export function loginPath(reason?: LoginReason): string {
  return reason ? `/login?reason=${reason}` : "/login";
}

/** The notice for a `?reason=` value; undefined for none or an unknown value (the URL is user-editable). */
export function getLoginNotice(reason: string | null): string | undefined {
  return reason !== null && isLoginReason(reason) ? notices[reason] : undefined;
}

function isLoginReason(value: string): value is LoginReason {
  // Own keys only, so "toString" or "constructor" in the URL don't match.
  return Object.hasOwn(notices, value);
}

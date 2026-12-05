import { useSyncExternalStore } from "react";
import { Navigate, Outlet } from "react-router";

import { PageLoader } from "@/components/PageLoader";
import { loginPath } from "@/features/auth/login-reason";
import { useSession } from "@/hooks/useSession";
import { getSessionEndReason, subscribeSession } from "@/lib/session-store";

export function ProtectedLayout() {
  const session = useSession();
  // Subscribed rather than read directly so the value is never a cached copy;
  // it changes together with the session.
  const endReason = useSyncExternalStore(subscribeSession, getSessionEndReason);

  // The route loader guarantees a session on entry; this covers it ending later
  // while the page is open (logout, refresh rejected, session revoked).
  if (!session) {
    // Only a session the server ended gets explained; after "Log out" the user knows why.
    const to = loginPath(endReason === "rejected" ? "session-ended" : undefined);
    return (
      <>
        <Navigate to={to} replace />
        {/* Navigate renders nothing, and this layout stays on screen until the
            login page's code has loaded; the loader fills that gap. "auth"
            matches the login page's background so it doesn't jump. */}
        <PageLoader variant="auth" />
      </>
    );
  }

  return <Outlet />;
}

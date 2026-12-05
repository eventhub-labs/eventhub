import { Navigate, Outlet } from "react-router";

import { PageLoader } from "@/components/PageLoader";
import { useSession } from "@/hooks/useSession";

export function ProtectedLayout() {
  const session = useSession();

  // The route loader guarantees a session on entry; this covers it ending later
  // while the page is open (logout, refresh rejected, session revoked).
  if (!session) {
    return (
      <>
        <Navigate to="/login" replace />
        {/* Navigate renders nothing, and this layout stays on screen until the
            login page's code has loaded; the loader fills that gap. "auth"
            matches the login page's background so it doesn't jump. */}
        <PageLoader variant="auth" />
      </>
    );
  }

  return <Outlet />;
}

import { Navigate, Outlet } from "react-router";

import { useSession } from "@/hooks/useSession";

export function ProtectedLayout() {
  const session = useSession();

  // The route loader guarantees a session on entry; this covers it ending later
  // while the page is open (refresh rejected, session revoked).
  if (!session) return <Navigate to="/login" replace />;

  return <Outlet />;
}

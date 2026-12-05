import { useState } from "react";
import { useNavigate } from "react-router";

import { logoutUser } from "@/api/auth";
import { NetworkError } from "@/api/http";
import { NETWORK_ERROR_MESSAGE } from "@/lib/error-messages";

export function useLogout() {
  const navigate = useNavigate();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setIsPending(true);
    setError(null);
    try {
      await logoutUser();
    } catch (failure) {
      setError(
        failure instanceof NetworkError
          ? NETWORK_ERROR_MESSAGE
          : "Couldn't log out. Please try again.",
      );
      setIsPending(false);
      return;
    }
    // ProtectedLayout also redirects once the session is cleared; navigating here
    // keeps logout working when the button is used outside the protected area.
    navigate("/login", { replace: true });
  }

  return { logout, isPending, error };
}

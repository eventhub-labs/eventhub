import { useSyncExternalStore } from "react";

import { getSession, subscribeSession } from "@/lib/session-store";

export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession);
}

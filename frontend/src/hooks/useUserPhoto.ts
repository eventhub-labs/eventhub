import { useEffect, useSyncExternalStore } from "react";

import { getUserPhoto, loadUserPhoto, subscribeUserPhoto } from "@/lib/user-photo-store";

/**
 * Object URL of the signed-in user's photo for an `<img>`, or null while it
 * loads, when there is none (`imgUrl` null) or when it failed. Pass the
 * session's `imgUrl`.
 */
export function useUserPhoto(imgUrl: string | null): string | null {
  useEffect(() => {
    if (imgUrl) loadUserPhoto(imgUrl);
  }, [imgUrl]);

  return useSyncExternalStore(subscribeUserPhoto, () => getUserPhoto(imgUrl));
}

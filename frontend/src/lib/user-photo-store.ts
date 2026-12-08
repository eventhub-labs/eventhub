import { getCurrentUserPhoto } from "@/api/users";
import { getSession, subscribeSession } from "@/lib/session-store";

// The signed-in user's photo, downloaded once and shared by every avatar
// (profile header, photo dialog, top bar). GET /users/me/img needs the access
// token, so the photo is fetched as a file and shown through an object URL.
// Keyed by imgUrl, a file name the backend changes on every upload.

interface CachedPhoto {
  imgUrl: string;
  /** Null while it downloads, or when it couldn't be loaded (avatars show initials). */
  objectUrl: string | null;
}

let cached: CachedPhoto | null = null;
const listeners = new Set<() => void>();

function replace(next: CachedPhoto | null) {
  // An object URL holds the file in memory until it's revoked.
  if (cached?.objectUrl) URL.revokeObjectURL(cached.objectUrl);
  cached = next;
  listeners.forEach((listener) => listener());
}

/** The photo for this imgUrl once it's loaded, otherwise null. */
export function getUserPhoto(imgUrl: string | null): string | null {
  return imgUrl !== null && cached?.imgUrl === imgUrl ? cached.objectUrl : null;
}

/** Starts downloading the photo, unless it's already loaded, on its way, or failed. */
export function loadUserPhoto(imgUrl: string) {
  if (cached?.imgUrl === imgUrl) return;
  replace({ imgUrl, objectUrl: null });
  getCurrentUserPhoto().then(
    (photo) => {
      // A newer upload or a logout replaced this entry while it downloaded.
      if (cached?.imgUrl !== imgUrl) return;
      replace({ imgUrl, objectUrl: URL.createObjectURL(photo) });
    },
    // No retry: a missing file (404) or a failed download leaves the initials
    // until the next upload or page load.
    () => {},
  );
}

/** Shows a just-uploaded file under its new imgUrl, without downloading it again. */
export function setUserPhoto(imgUrl: string, photo: Blob) {
  replace({ imgUrl, objectUrl: URL.createObjectURL(photo) });
}

/** Frees the cached photo, e.g. after it was removed. */
export function clearUserPhoto() {
  if (cached) replace(null);
}

export function subscribeUserPhoto(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// The next account signed in to this tab must not see this photo.
subscribeSession(() => {
  if (!getSession()) clearUserPhoto();
});

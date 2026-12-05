// Remembers that this browser had a session, so the login page can tell "your
// session has ended" from "please log in": the server answers a missing,
// expired and revoked refresh cookie alike. Holds only a marker, never a token
// or user data (project.md §7).
const KEY = "eventhub.had-session";

export function rememberSignedIn(): void {
  withStorage((storage) => storage.setItem(KEY, "1"));
}

export function forgetSignedIn(): void {
  withStorage((storage) => storage.removeItem(KEY));
}

export function wasSignedIn(): boolean {
  return withStorage((storage) => storage.getItem(KEY) === "1") ?? false;
}

// Storage can be missing (Node in tests) or throw (blocked by browser settings,
// full). The marker only picks between two messages, so failures are ignored.
function withStorage<T>(action: (storage: Storage) => T): T | undefined {
  try {
    if (typeof localStorage === "undefined") return undefined;
    return action(localStorage);
  } catch {
    return undefined;
  }
}

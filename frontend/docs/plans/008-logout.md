# 008 — Logout

## Goal

A "Log out" button on the dashboard ends the session on the server
(`POST /auth/logout`, which also clears the refresh cookie), clears the
in-memory session and goes to `/login`. First caller of `apiRequest()`.

## Decisions

- Button: glass capsule on the dashboard placeholder, under "Signed in as …".
  The real dashboard task can move it into a header / user menu.
- After logout → `/login` (same place an expired session ends up).
- Network / 5xx failure: show an error and stay signed in — the refresh
  cookie is still valid on the server, so clearing only locally would be
  undone by a reload. A 4xx (session already revoked / expired) counts as
  logged out.
- `refreshSession()` moves from `api/auth.ts` to `api/client.ts` so
  `auth.ts` can use `apiRequest()` without a circular import
  (`http` ← `client` ← `auth`). Code moves unchanged.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `src/api/client.ts` | receives `refreshSession()` |
| modify | `src/api/auth.ts` | `refreshSession()` removed; `logoutUser()` added |
| modify | `src/features/auth/require-session.ts` | new import path |
| create | `src/features/auth/hooks/useLogout.ts` | pending / error state, navigate |
| create | `src/features/auth/components/LogoutButton.tsx` | button + error |
| modify | `src/pages/DashboardPage.tsx` | render the button |
| modify | `src/api/auth.test.ts` | `logoutUser` tests |

## API (verified in `../backend/src/main/java/com/eventhub/eventapp/`)

- `POST /auth/logout` — `auth/controller/AuthController.java` (`logout()`, `loggedOut()`), `auth/service/SessionService.java` (`revokeSession`), `config/ApiSecurityErrorHandler.java`
- CORS preflight from `http://localhost:5173` with `Authorization` + credentials: 200 (tested live)

## How to verify

1. Register → `/dashboard`, `refreshToken` cookie present.
2. "Log out" → "Logging out…" → `/login`, cookie gone.
3. Back / open `/dashboard` → `/login`.
4. Register, go Offline, "Log out" → error, still on dashboard; online → works.
5. Before logging out, reload `/dashboard` → still signed in.

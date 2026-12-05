# 012 — Explain on the login page why the user is there

## Goal

When a user lands on `/login` because their session ended, or because they
opened a protected page while signed out, the login card says why. A
deliberate "Log out" shows no message.

## Decisions

- **Q1 → A:** a `localStorage` marker (`eventhub.had-session` = `"1"`, never a
  token or user data) remembers that this browser had a session. The server
  answers a missing, expired and revoked refresh cookie alike
  (`401 INVALID_REFRESH_TOKEN`), so without it "expired" and "never signed in"
  can't be told apart.
- **Q2:** "Your session has ended. Please log in again." /
  "Please log in to continue." — in an indigo glass box under the "Log in"
  heading, `role="status"`. Nothing after "Log out".
- The reason travels as `?reason=` (`loginPath()`), because a loader redirect
  can't carry navigation state.
- The session store records why the session ended (`"logout"` / `"rejected"`)
  so `ProtectedLayout` can tell a server rejection from "Log out".
- `requireSession` reads the marker before refreshing; every ended session
  (logout or rejected refresh) removes it.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/lib/session-hint.ts` | the marker; no-op when storage is unavailable |
| modify | `src/lib/session-store.ts` | end reason; sets / removes the marker |
| modify | `src/api/client.ts` | rejected refresh → `clearSession("rejected")` |
| create | `src/features/auth/login-reason.ts` | `loginPath`, `getLoginNotice` |
| modify | `src/features/auth/require-session.ts` | `session-ended` / `login-required` redirect |
| modify | `src/features/auth/components/ProtectedLayout.tsx` | reason for a server rejection only |
| modify | `src/pages/LoginPage.tsx` | reads `?reason` |
| modify | `src/features/login/components/LoginForm.tsx` | `notice` prop |
| create | `src/components/FormNotice.tsx` | info box |
| create | tests for session store, login reason, require-session, client | |
| modify | `project.md` | §7, §10 |

## API (verified in `../backend/src/main/java/com/eventhub/eventapp/`)

- `POST /auth/refresh` — `auth/controller/AuthController.java:67-82`; all refresh failures → `INVALID_REFRESH_TOKEN` (`auth/service/SessionService.java:123`)

## Risks

- `?reason=` stays in the URL: reload / Back shows the message again.
- An expired user who lands on the welcome page first loses the marker there
  (its background check is rejected), so `/dashboard` then says
  "Please log in to continue."
- "Ended while on the page" can't be triggered in the UI until the dashboard
  makes API calls; unit tests cover it.

## How to verify

1. Log in → DevTools → Application → Cookies → delete `refreshToken` → reload `/dashboard` → "Your session has ended. Please log in again." → log in → message gone.
2. Log out → no message; then type `/dashboard` → "Please log in to continue."
3. Clear site data → open `/dashboard` → "Please log in to continue."
4. Backend stopped → reload `/dashboard` → plain `/login`, no message.

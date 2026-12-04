# 004 — Register logic + session storing

## Goal

Wire the register form to `POST /auth/register`, keep the session (access
token + user) in memory only, restore it after a reload via `POST /auth/refresh`
(httpOnly cookie), and add a protected `/dashboard` placeholder that sends
unauthenticated users to `/login`.

## Decisions

- CORS blocker (`CorsConfig.java` allows only `"http://localhost3000"`, no
  credentials) is fixed on the backend side: allow `http://localhost:5173` +
  `setAllowCredentials(true)`. No Vite proxy.
- `409 USER_ALREADY_EXISTS` is shown under Email / Username based on the
  backend message prefix (`AuthService.register`); falls back to a form-level
  error if the text doesn't match.
- Authenticated `apiRequest()` (Bearer, refresh when token missing / expiring /
  rejected, retry once) is built now, even though nothing calls it yet.
- Session lives in a module store read through `useSyncExternalStore` — no
  Zustand / TanStack Query. Nothing goes to `localStorage` / `sessionStorage`.
- Concurrent refreshes share one request; a `409 REFRESH_TOKEN_ALREADY_USED`
  (another tab) is retried once after ~1 s.
- Access token expiry is read from the JWT `exp` claim (no library, no
  signature check); refresh if < 30 s remain.
- Out of scope: login form wiring, logout button, redirecting signed-in users
  away from `/login` / `/register`, return-to-page after login.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/vite-env.d.ts` | type `VITE_API_URL` |
| create | `src/types/api.ts` | `ErrorCode`, error DTOs |
| create | `src/types/auth.ts` | register / refresh DTOs, `SessionUser`, `Session` |
| create | `src/lib/session-store.ts` | in-memory session store |
| create | `src/api/http.ts` | low-level fetch + `ApiError` / `NetworkError` |
| create | `src/api/auth.ts` | `registerUser()`, `refreshSession()` |
| create | `src/api/client.ts` | `apiRequest()` for protected endpoints |
| create | `src/hooks/useSession.ts` | React binding to the store |
| create | `src/features/auth/require-session.ts` | route loader guard |
| create | `src/features/auth/components/ProtectedLayout.tsx` | redirect if session ends on the page |
| create | `src/components/PageLoader.tsx` | `HydrateFallback` while restoring |
| create | `src/components/FormError.tsx` | form-level error message |
| create | `src/features/register/hooks/useRegisterForm.ts` | form + submit + server errors |
| create | `src/pages/DashboardPage.tsx` | placeholder |
| modify | `src/features/register/components/RegisterForm.tsx` | use hook, pending state, form error |
| modify | `src/router.ts` | protected pathless route + `/dashboard` |
| modify | `project.md` | client state, routes, decisions |

## API (verified in `../backend/src/main/java/com/eventhub/eventapp/`)

- `POST /auth/register` — `auth/controller/AuthController.java`, `auth/dto/RegisterRequestDTO.java`, `auth/dto/RegisterResponseDTO.java`, `auth/service/AuthService.java`
- `POST /auth/refresh` — `auth/controller/AuthController.java`, `auth/dto/RefreshResponseDTO.java`, `auth/service/SessionService.java`
- Errors — `common/exception/ErrorCode.java`, `common/exception/GlobalExceptionHandler.java`, `config/ApiSecurityErrorHandler.java`
- TTLs — `src/main/resources/application.properties` (access 900 s, refresh 14 days)

## How to verify (after the backend CORS fix)

1. `/register` → submit a new user → "Creating account…" → `/dashboard` with your username.
2. DevTools → Cookies: `refreshToken` is HttpOnly, path `/auth/refresh`; local/session storage empty.
3. Reload `/dashboard` → brief loader → still on dashboard; one `POST /auth/refresh` 200.
4. Same email again → error under Email; same username → under Username.
5. Backend stopped → submit → form-level network error, button re-enabled.
6. Private window → `/dashboard` → `/login`. Same after deleting the cookie and reloading.

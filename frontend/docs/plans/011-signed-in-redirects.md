# 011 — Signed-in users on the welcome, login and register pages

## Goal

When signed in, the welcome page offers "Go to dashboard" instead of
"Log in / Sign up", and `/login` / `/register` send the user to `/dashboard`.
Works after a reload too, when the session must first be restored from the
refresh cookie.

## Decisions

- **Q1 → B:** the welcome page is not held back. It starts the session check
  in an effect (`restoreOptionalSession`) and shows at once; a signed-in user
  sees the buttons switch a moment later. Consequence: `/` gets no loader, and
  `WelcomePage.tsx` is changed instead of adding a loader to `/` in `router.tsx`.
- **Q2:** header → one solid "Go to dashboard"; hero → one solid
  "Go to dashboard →".
- **Q3:** fake-backend test helpers moved to `src/api/test-helpers.ts`.
- `/login` and `/register` get a blocking `redirectIfSignedIn` loader (runs
  alongside the lazy page code), so the forms never show to a signed-in user.
- The server is asked once per page load; after a definite answer (success, or
  a 4xx rejection) memory is trusted. Network errors and 5xx are asked again.
- `requireSession` (protected routes) is unchanged.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/features/auth/optional-session.ts` | `restoreOptionalSession`, `redirectIfSignedIn` |
| create | `src/features/auth/optional-session.test.ts` | loader tests |
| create | `src/api/test-helpers.ts` | shared `stubFetch`, `jsonResponse`, `tokenExpiringAt` |
| modify | `src/api/auth.test.ts` | use the shared helpers |
| modify | `src/router.tsx` | loaders on `/login`, `/register` |
| modify | `src/pages/WelcomePage.tsx` | start the background restore |
| modify | `src/features/welcome/components/WelcomeHeader.tsx` | dashboard button when signed in |
| modify | `src/features/welcome/components/HeroSection.tsx` | dashboard button when signed in |
| modify | `project.md` | §6 routes, §10 decision |

## API (verified in `../backend/src/main/java/com/eventhub/eventapp/`)

- `POST /auth/refresh` — `auth/controller/AuthController.java:67`, `auth/dto/RefreshResponseDTO.java` (returns user fields + token)

## Risks

- Login in another tab isn't seen by public pages until a reload.
- After logout, opening `/login` may send one extra refresh request (401) if
  the session was restored by the dashboard guard.

## How to verify

1. Signed in, hard-reload `/` → page shows at once, buttons switch to "Go to dashboard".
2. Signed in, type `/login`, `/register` → `/dashboard`; Back doesn't return to the form.
3. Signed out → auth links and forms show; one `/auth/refresh` (401) on first load, none while clicking between public pages.
4. Log out → login form, not bounced back.
5. Backend stopped → `/`, `/login`, `/register` render as signed out.

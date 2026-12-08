# Project: Event-Hub

> Project context for the AI agent and for me. Rules for _how_ the agent works are in `CLAUDE.md`.
> Fill in every `TODO`. Keep this file up to date when decisions change.

---

## 1. Overview

- **What it is:** EventHub is a full-stack web application for creating and managing events, inviting participants, coordinating dates, and organizing event-related tasks and communication.
- **Who it's for:** It is designed for groups of friends, teams, communities, and other users who need a simple way to plan and coordinate events together.
- **Main problem it solves:** EventHub centralizes event planning in one place, reducing the need to manage dates, participants, tasks, and discussions across multiple apps or message threads.
- **Purpose of this repo:** a learning project for practicing work with an AI coding agent. I write tasks and review all code; the agent implements.

## 2. Scope

### Main features (MVP)

- [x] — Welcome page
- [x] — Login/Register pages
- [x] — Login / logout (access + refresh token)
- [ ] — Dashboard
- [ ] — User profile page

### Later (not now)

- Events creating
- Router error screen — a root `errorElement` so a failed page load (e.g. offline when opening a page whose code isn't downloaded yet) or an unexpected error shows our own page instead of React Router's default "Unexpected Application Error!"
- "Couldn't reach the server" screen for protected pages — when the backend is down on a reload, `requireSession` currently redirects to `/login` (no notice) although the session may still be valid; show a retry screen instead
- Session sync between tabs — logging out (or in) in one tab should update other open tabs right away (e.g. `BroadcastChannel`, no dependency); today another tab only notices on its next API request or reload
- Invitations badge — count pill on the sidebar's Invitations item (design reference). Waiting for the backend: pending invitations exist in the data (`user_events.status = 'INVITED'`) but no endpoint counts them yet. Ship it with the invitations page, not on the disabled item. Decide the server-state approach first (§4); refresh on dashboard load, every 60 s in visible tabs only, on tab focus and after accept / decline. No pill while loading, on error or at 0; the count goes in the link's screen reader name ("Invitations, 3 pending")
- Notifications badge — dot on the top bar bell, count on the drawer's Notifications row on phones. Waiting for the backend: no notifications model or endpoint yet (needs an unread count, a list, mark as read). Ship it with a notifications panel behind the bell. Same fetching and refresh as the invitations badge, one timer for both counts; the bell's name carries the count ("Notifications, 2 unread")
- Profile stats — "Events organised" and "Events joined" in the profile header show a "—" placeholder. Waiting for the backend: there are no event count endpoints
- Delete account — the profile's Delete account button does nothing yet. Needs a confirmation dialog (`ModalDialog`, `GlassButton variant="danger"`) that asks for the password and says it can't be undone. Backend (`UserController.deleteProfile`, `DeleteAccountRequestDTO`): `DELETE /users/me` with `{ password }` (8–255) → `204`, refresh cookie cleared, all tokens invalid. A wrong password is `401 INVALID_CREDENTIALS` (the API client passes it through, as for the password card): show it under the field. While the user owns events it's `409 USER_OWNS_EVENTS` (checked after the password): say to transfer or delete them first. Memberships, votes, sessions and the photo are removed, comments stay with a deleted author; the dialog should say so. On success clear the session and go to `/`. The card's description text comes with it
- Profile photo — backend checks. Uploading and removing work (`docs/plans/022-profile-photo-upload.md`, `023-profile-photo-removal.md`). Waiting for the backend: a file type check (`PATCH /users/me/img` accepts any file, so the browser check in `photo-file.ts` is the only one) and the right `Content-Type` on `GET /users/me/img` (it says `application/json`; browsers still show JPG / PNG / WebP)
- Sign out other devices after a password change — waiting for the backend: `PATCH /users/me/password` leaves every other session signed in. It belongs in the backend, in the same step as the change; the frontend could only list `GET /auth/sessions` and end each with `DELETE /auth/sessions/{id}`, which can partly fail. Once it's done, the password card can say "You were signed out on other devices"

### Out of scope

- Backend development (separate project, owned by someone else / done separately).

## 3. Architecture

```
project-root/
├── backend/      # separate app (API), runs in Docker — read-only for the agent
└── frontend/     # this repo/folder — React SPA, the agent works here
```

- **Frontend:** single-page app (React + Vite) talking to the backend over HTTP (JSON REST).
- **Backend:** separate service in `../backend/`. Source of truth for API contracts.
- **Communication:** `fetch`-based API client in `src/api/`, base URL from `VITE_API_URL`.

## 4. Tech stack

| Area               | Choice                                               | Notes                                                    |
| ------------------ | ---------------------------------------------------- | -------------------------------------------------------- |
| Framework          | React 19 + TypeScript (strict)                       | function components + hooks                              |
| Build tool         | Vite                                                 |                                                          |
| Styling            | Tailwind CSS v4                                      | theme tokens in `src/index.css`                          |
| UI base            | shadcn/ui                                            | added via `pnpm dlx shadcn@latest add`                   |
| Glass UI           | website-glass (https://websiteglass.com)             | shadcn registry: `https://websiteglass.com/r/glass.json` |
| Routing            | React Router v8 (data mode)                          | `createBrowserRouter` in `src/router.tsx`                |
| Server state       | React Router loaders (data mode)                     | non-critical data returned as an unawaited promise and shown with `<Suspense>` + `<Await>` (e.g. `profileLoader`); revisit (e.g. TanStack Query) when polling / refetch on focus are needed (badges) |
| Forms + validation | React Hook Form + Zod (`@hookform/resolvers`)        | schemas live next to the feature (`*-schema.ts`)         |
| Client state       | Module store + `useSyncExternalStore`                | session only (`src/lib/session-store.ts`); revisit if more client state appears |
| Markdown           | `react-markdown` + `remark-gfm`                      | `MarkdownContent` renders user text safely (no raw HTML, no images); `MarkdownEditor` = glass textarea + toolbar + preview |
| Phone numbers      | `libphonenumber-js` (default `min` metadata)         | `PhoneInput` groups the number as it's typed (`AsYouType`, `src/lib/phone-format.ts`); the backend gets `+` and digits only. Loaded with the profile page only |
| Testing            | Vitest (Node environment)                            | function tests only, next to the code (`*.test.ts`); no UI rendering. Projects: `unit` (fake backend, `pnpm test`) and `integration` (`*.integration.test.ts`, real backend, `pnpm test:integration`) |
| Lint / format      | ESLint + Prettier                                    |                                                          |

> Note: website-glass lists Next.js among its tech; we use Vite. Components are copied as source, so they should work in Vite — if one relies on Next-specific APIs, the agent must flag it rather than work around it silently.

## 5. Design & UI

- **Visual style:** glassmorphism / Apple "Liquid Glass" / dark mode.
- **Backgrounds:** glass effects need something behind them (gradient, image, blurred shapes).
- **Colors / typography:** Figtree Variable font (`@fontsource-variable/figtree`) / Shadcn Neutral Colors / Shadcn Maia style — defined as Tailwind theme tokens.
- **Responsive:** desktop-first / default tailwindcss supported breakpoints.
- **Design reference:** `./docs/design` - will include all design references if exist.
- **Component choice rule:** glass component first, plain shadcn/ui fallback, custom only if neither fits.

## 6. Pages / routes

| Route       | Page          | Auth required | Description                                                                             |
| ----------- | ------------- | ------------- | --------------------------------------------------------------------------------------- |
| `/`         | Welcome       | no            | Welcome page with short site info and links to redirect user to auth or dashboard pages; shows "Go to dashboard" once a session is known (restored in the background, the page doesn't wait) |
| `/login`    | Login Page    | no            | Login page with form; signed-in users are redirected to `/dashboard` (`redirectIfSignedIn` loader) |
| `/register` | Register Page | no            | Register page with form; signed-in users are redirected to `/dashboard` (`redirectIfSignedIn` loader) |
| `/dashboard` | Dashboard    | yes           | Empty content for now; guarded by `requireSession` loader + `ProtectedLayout`           |
| `/profile`  | Profile       | yes           | Header, personal information (incl. markdown "About you"), password, delete account. "Member since" and the personal information form come from `GET /users/me` (`profileLoader`); the form shows the session's values, disabled, until it answers, and saves to `PATCH /users/me` (the session is updated, so the header and top bar follow). The photo dialog uploads and removes the photo (`PATCH` / `DELETE /users/me/img`); the password card changes the password (`PATCH /users/me/password`); delete account sends nothing yet. Linked from the avatar menu |

Signed-in pages render inside `DashboardLayout` (`src/features/dashboard/`): glass sidebar (a left drawer below `lg`) and top bar. The top bar title comes from the route `handle: { title }`. Nav items whose page doesn't exist yet show as "coming soon" (`to: null` in `nav-items.ts`).

## 7. Authentication (frontend side)

- **Method:** access (store in memory) + refresh tokens (implemented by the backend).
- Details from backend:
  - Where cookise stored: httpOnly cookies - refresh token; response body - access token.
  - When to refresh: on 401, on token expired, no access token in memory
  - CORS: `credentials: 'include'`
  - Protected routes redirect to `/login` when not authenticated.
  - For protected requests, use the accessToken returned by /auth/login
  - Authorization: Bearer <accessToken>
  - API client retries once after a successful refresh; on refresh failure → logout + redirect.
  - Never store tokens in `localStorage` unless the backend design requires it (discuss first).
  - The only thing in `localStorage` is the marker `eventhub.had-session` = `"1"` (`src/lib/session-hint.ts`): set when a session starts, removed when one ends. It lets the login page say "Your session has ended" instead of "Please log in to continue", since the backend answers a missing, expired and revoked refresh cookie alike.
  - Redirects to `/login` may carry `?reason=session-ended` or `?reason=login-required` (`src/features/auth/login-reason.ts`); the login card shows the matching notice. A deliberate "Log out" carries none.

## 8. Backend API

> Placeholder — the agent should verify everything here against `../backend/` before using it.

- **Base URL (local):** `http://localhost:8080`
- **API docs:** `http://localhost:8082/v3/api-docs`
- **Swagger UI** available at `http://localhost:8082`
- **Where to look in the backend code:**
  - Routes / controllers — `backend/src/main/java/com/eventhub/eventapp/**/controller/` Check Spring mapping annotations for current endpoints.
  - DTOs / schemas — `backend/src/main/java/com/eventhub/eventapp/**/dto/` Database migrations are in `backend/src/main/resources/db/migration/`
  - Auth — `backend/src/main/java/com/eventhub/eventapp/auth/` and `backend/src/main/java/com/eventhub/eventapp/config/`

### Running the backend

- Use dockerfile located inside backend root.
- Before starting, navigate to `../` and pull repository
  - After pulling new data, reassemble docker container.
- Start docker container using:

```bash
docker compose up -d
```

- API base URL: `http://localhost:8080`

## 9. Environment variables

Defined in `frontend/.env` (not committed). Template in `frontend/.env.example`.

| Variable       | Example                 | Description      |
| -------------- | ----------------------- | ---------------- |
| `VITE_API_URL` | `http://localhost:8080` | backend base URL |
|                |                         |                  |

## 10. Decisions log

Record important decisions so the agent (and future me) knows why things are the way they are.

| Date       | Decision                        | Reason                             |
| ---------- | ------------------------------- | ---------------------------------- |
| 2026-12-02 | React + Vite instead of Next.js | backend is separate; SPA is enough |
| 2026-12-03 | React Hook Form + Zod for forms | custom inline errors instead of browser validation; rules mirror backend DTOs |
| 2026-12-04 | Session in a module store, access token in memory only; restored via `/auth/refresh` in a route loader | no dependency; the API client needs the token outside React |
| 2026-12-04 | Vitest for function tests only, backend faked by stubbing `fetch` | UI is checked manually; no jsdom / Testing Library / MSW needed |
| 2026-12-04 | Routes load their page on demand (`lazy`), except welcome and 404 | keeps zod / react-hook-form out of the first download; main chunk 505 → 369 kB |
| 2026-12-05 | Separate `integration` test project against the real backend; each run creates its own user and deletes it via `DELETE /users/me` | catches API contract drift the fetch stubs can't; kept out of `pnpm test` so unit tests never need the backend |
| 2026-12-05 | Public pages restore the session once per page load and then trust memory; welcome restores in the background, `/login` and `/register` wait and redirect signed-in users | welcome page shows instantly (brief button switch accepted); auth forms never show to a signed-in user; no refresh request on every public-page visit |
| 2026-12-05 | `localStorage` marker (no token) to tell "session ended" from "never signed in"; reason passed to `/login` as a query parameter | the refresh cookie is httpOnly and an expired one is simply gone, so only the browser can remember it had a session; loader redirects can't carry navigation state |
| 2026-12-07 | Markdown for user-written text: `react-markdown` + `remark-gfm` with our own glass editor (Write / Preview tabs, toolbar); no images; headings shifted down two levels; "About you" capped at 1000 characters | safe by default and styled with Tailwind only; ready-made editors bring their own CSS / theme; images would reveal viewers' IPs to any server; the backend limit must match |
| 2026-12-08 | Phone field grouped per country with `libphonenumber-js`, sent without spaces; validation stays the backend's regex | grouping needs per-country rules (country codes are 1–3 digits); the library's stricter checks would refuse numbers the backend accepts; lazy route keeps it out of the first download |
| 2026-12-08 | Profile form sends only the fields that differ from the saved profile; a saved phone can't be emptied | the backend treats a missing field as "keep" and rejects `""` for phone, so there is no way to remove one yet; the form requires an email although the backend accepts an empty one (that account could no longer log in) |
| 2026-12-08 | Server data through React Router loaders; data a page can do without (e.g. "Member since") is returned unawaited and resolves to `null` on failure | no dependency, same mechanism as `requireSession`; the page opens at once from the session instead of waiting for the server; no error screen exists yet (`errorElement` is a "Later" item) |
| TODO       |                                 |                                    |

## 11. Current status

- **Phase:** MVP — auth done, signed-in area started
- **Done:**
  - Welcome page
  - Login / Register pages
  - Login / logout with access + refresh tokens: session restore on reload, signed-in redirects, "session ended" notice; unit + integration tests
  - Dashboard layout: glass sidebar and top bar, mobile drawer, placeholders for features not built yet, page titles in the browser tab. Dashboard content is still empty; `/profile` is a placeholder
- **In progress:** user profile page (`/profile`). UI done (`docs/plans/016-profile-page-ui.md`, `017-about-you-markdown.md`, `018-profile-photo-dialog.md`): personal information filled from `GET /users/me` (session values and a disabled form while loading, "Try again" when it fails) and saved with `PATCH /users/me` (`docs/plans/020-profile-update.md`), profile photo uploaded and removed from the photo dialog and shown in the header, the dialog and the top bar (`docs/plans/022-profile-photo-upload.md`, `023-profile-photo-removal.md`), password change (`docs/plans/024-change-password.md`). "Member since" comes from `GET /users/me` (`docs/plans/019-member-since.md`)
- **Next:** to be decided. The profile page is done except Delete account, which is planned for later (see "Later")

## 12. Task template

How I write tasks for the agent:

```
Task: <short title>
Goal: <what should work when done>
Details:
- ...
Acceptance criteria:
- [ ] ...
- [ ] ...
Out of scope: <what NOT to touch>
Backend: <endpoints involved, if any>
```

# 019 — "Member since" in the profile header

## Goal

Replace the "Member since —" placeholder in the profile header with the join
date from `GET /users/me`. First server data outside auth; the date isn't in
the login / refresh response, so it isn't in the session.

## Backend (checked)

`user/dto/FullProfileInfoResponseDTO.java`, `user/controller/UserController.java`,
`db/migration/V7__add_user_created_at.sql`, the running API's `/v3/api-docs`
and a real response:

- `GET /users/me` → `username, name, surname, imgUrl, phone, email, aboutMe, created_at`.
- `created_at` is snake_case (the other fields are camelCase), an ISO
  date-time in UTC with microseconds: `"2026-12-08T19:28:01.738927Z"`.
- `null` for accounts created before the field existed (no backfill).

## Decisions

- **Q1 → B:** a React Router loader on `/profile`, no new dependency. It
  returns the request as an unawaited promise (`{ profile }`), so the page
  opens at once from the session and the date streams in through
  `<Suspense>` + `<Await>`. A failed request resolves to `null` (no error
  screen; a rejected refresh still ends the session through `apiRequest`).
- **Q2:** "Member since December 2026" (month + year, English, user's time
  zone) in `<time dateTime>`; "—" while loading (screen readers: "loading");
  left out when `created_at` is null or the request failed.
- Fractional seconds are cut to milliseconds before parsing: JS's date format
  defines exactly three digits, more is browser-specific.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/types/user.ts` | `CurrentUserProfile` mirroring `FullProfileInfoResponseDTO` |
| create | `src/api/users.ts` + test | `getCurrentUserProfile()` via `apiRequest` |
| create | `src/api/users.integration.test.ts` | real backend returns an ISO `created_at` for a new account |
| create | `src/features/profile/profile-loader.ts` + test | `/profile` loader; failure → `null` |
| create | `src/features/profile/member-since.ts` + test | `formatMemberSince()` |
| create | `src/features/profile/components/MemberSince.tsx` | Suspense + Await part of the meta line |
| modify | `src/router.tsx` | loader on `/profile` |
| modify | `src/pages/ProfilePage.tsx` | reads the loader data |
| modify | `src/features/profile/components/ProfileHeader.tsx` | renders `MemberSince` |
| modify | `project.md` | §4 server state, §10 decision, §2 Later, §11 |

# 016 — Profile page UI (part 1 of 2)

## Goal

Replace the `/profile` placeholder with the layout from
`docs/design/references/user-page.png`: header card (avatar with camera button,
full name, `@username · email · Member since`, stat tiles), Personal
information card, Password card and Delete account card. UI only — nothing is
sent to the backend yet.

Split from the original task:

1. **This task:** the whole page except "About you".
2. **Next:** "About you" markdown field (editor library, allowed markdown,
   length limit), then wiring the forms to the `/users/me` endpoints.

## Decisions

- **Q1 → A:** fields are filled from the session (name, surname, username,
  email); phone stays empty (not in the session, needs `GET /users/me`). Fields
  are editable, Cancel resets them (uncontrolled inputs + `type="reset"`).
  Save changes, Update password, Delete account and the camera button look as
  in the design but send nothing; form submits are prevented.
- **Q2:** "Member since", "Events organised" and "Events joined" show a
  placeholder ("—", "not available yet" for screen readers). The backend has
  no `createdAt` on users and no count endpoints. Added to project.md "Later".
- **Q3:** Delete account card shows its heading and button only. The design's
  text ("removes your profile and your events") contradicts the backend, which
  refuses while the user owns events (`USER_OWNS_EVENTS`). The full flow is a
  project.md "Later" bullet.
- Layout: two columns (≈ 4:3) from `xl`, stacked below; stat tiles move under
  the name on narrow screens.
- Components: `GlassSurface` for the cards (rose `tintColor` for Delete
  account), `GlassInput`, `GlassButton` (`solid` for Save changes, `capsule`
  for the rest), our `FormField` and `PasswordInput`. Avatar = initials circle
  like the top bar (`getInitials`); no glass avatar exists.
- The "full name or username" logic is copied from `UserMenu`, not refactored
  (follow-up).

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/features/profile/components/ProfileHeader.tsx` | avatar, name, meta line, stat tiles |
| create | `src/features/profile/components/PersonalInfoCard.tsx` | profile fields, Cancel / Save changes |
| create | `src/features/profile/components/PasswordCard.tsx` | current + new password, Update password |
| create | `src/features/profile/components/DeleteAccountCard.tsx` | red-tinted card with the button |
| modify | `src/pages/ProfilePage.tsx` | composes the cards |
| modify | `project.md` | §2 Later, §6 route, §11 status |

## Backend

No requests in this task. For the wiring task (verified in
`backend/src/main/java/com/eventhub/eventapp/user/controller/UserController.java`
and `user/dto/*`): `GET` / `PATCH /users/me`, `PATCH /users/me/password`,
`DELETE /users/me` (requires the password), `PATCH /users/me/img`.
`ModifyProfileRequestDTO` has no `about` field yet.

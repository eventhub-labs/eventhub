# 023 — Remove the profile photo

## Goal

"Remove photo" in the photo dialog asks for confirmation, then removes the
photo; every avatar shows the initials again.

## Backend (checked)

`DELETE /users/me/img` → `204`, also when there is no photo; no body
(`user/controller/UserController.java` `deleteUserImg`,
`UserService.deleteUserImg`: `replaceImage(user, null, null)`, the file is
deleted after the commit). Afterwards `imgUrl` is `null` and
`GET /users/me/img` answers `404 AVATAR_NOT_FOUND`.

## Decisions

- **Q1 → A:** after a removal the dialog closes; focus returns to the camera
  button and the avatars switch to the initials.
- "Remove photo" shows only with a photo; the description says "Upload a new
  photo or remove the current one." with one, "Upload a new photo." without.
- The confirmation shows the current photo. While removing: "Removing…",
  Cancel and Escape do nothing. A failure shows on the confirmation, which
  stays open.
- On success the session's `imgUrl` becomes `null` (nothing is read back) and
  the cached photo is freed (`clearUserPhoto`).

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `src/api/users.ts` + test | `deleteCurrentUserPhoto()` |
| modify | `src/api/users.integration.test.ts` | removal; repeat answers 204 |
| modify | `src/lib/user-photo-store.ts` + test | `clearUserPhoto()` |
| modify | `src/features/profile/photo-file.ts` + test | removal error message |
| modify | `src/features/profile/hooks/useProfilePhotoDialog.ts` | removing state, request, errors |
| modify | `src/features/profile/components/ProfilePhotoDialog.tsx` | flag dropped, description |
| modify | `src/features/profile/components/RemovePhotoConfirm.tsx` | photo, "Removing…", error |
| modify | `project.md` | "Later" bullet, §6, §11 |

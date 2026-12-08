# 022 — Upload and update the profile photo

## Goal

Save in the photo dialog uploads the chosen file; the new photo shows in the
profile header, the dialog and the top bar, and a later upload replaces it.
Removing the photo is out of scope.

## Backend (checked)

`user/controller/UserController.java` (`modifyUserImg`, `getUserImg`),
`UserService.modifyUserImg` / `getUserImg`, `user/service/UserFileService.java`,
`common/exception/ErrorCode.java`, and a probe with a throwaway account:

- `PATCH /users/me/img`: multipart, field `file` → `204`. Over 1 MiB →
  `413 PAYLOAD_TOO_LARGE` (exactly 1 MiB passes). Any file type is accepted.
- `GET /users/me/img`: the bytes, labelled `Content-Type: application/json`
  (browsers still show JPG / PNG / WebP); `404 AVATAR_NOT_FOUND` without a
  photo; `no-store`.
- `imgUrl` is a file name (`<uuid>.png`) that changes on every upload.
- Deleting the account also deletes the photo.

## Decisions

- **Q1 → A:** "Remove photo" hidden (`PHOTO_REMOVAL_READY = false`) and the
  description says "Upload a new photo." until removal is wired.
- **Q2 → A:** while saving, Cancel, × and Escape do nothing.
- **Q3 → A:** the top bar avatar shows the photo (`ProfileAvatar` size `sm`).
- One shared cache (`src/lib/user-photo-store.ts`) per `imgUrl`; filled with
  the uploaded file after a save, so it isn't downloaded again; cleared when
  the session ends. Initials while loading or when the image can't be shown.
- `PhotoDropzone` got a `disabled` prop (not in the planned file list) so no
  other file can be chosen while saving.
- If re-reading `GET /users/me` fails after a successful upload, the dialog
  closes and the avatars show the new photo after the next page load.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `src/api/http.ts` + new `http.test.ts` | FormData bodies, Blob answers |
| modify | `src/api/users.ts` + tests | `uploadCurrentUserPhoto`, `getCurrentUserPhoto` |
| modify | `src/api/users.integration.test.ts` | upload round trip, new `imgUrl`, size limit |
| modify | `src/types/api.ts` | `AVATAR_NOT_FOUND` |
| create | `src/lib/user-photo-store.ts` + test | shared photo cache |
| create | `src/hooks/useUserPhoto.ts` | avatars read the cache |
| modify | `src/features/profile/photo-file.ts` + test | upload error message |
| modify | `src/features/profile/hooks/useProfilePhotoDialog.ts` | saving, upload, close blocked |
| modify | `src/features/profile/components/ProfilePhotoDialog.tsx` | Save wired, current photo, Remove hidden |
| modify | `src/features/profile/components/PhotoDropzone.tsx` | `disabled` |
| modify | `src/features/profile/components/ProfileAvatar.tsx` | `sm` size, initials on a broken image |
| modify | `src/features/profile/components/ProfileHeader.tsx` | header shows the photo |
| modify | `src/features/dashboard/components/UserMenu.tsx` | top bar shows the photo |
| modify | `project.md` | "Later" bullet, §6, §11 |

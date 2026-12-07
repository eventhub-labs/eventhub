# 018 — Profile photo dialog

## Goal

The camera button on the profile header opens a glass dialog following
`docs/design/references/profile-photo-dialog.png`: current photo, a drop zone
with "Browse files", Remove photo, Cancel and Save. "Remove photo" switches to
the confirmation from `profile-photo-remove-dialog.png`. Choosing a file
checks type and size and previews it.

## Backend (checked)

`user/controller/UserController.java`, `user/service/UserService.java`,
`user/service/UserFileService.java`, `application.properties`:

- `PATCH /users/me/img` (multipart, field `file`) → 204. Accepts any file type.
- No multipart limits configured → Spring Boot default: 1 MB per file
  (413 `PAYLOAD_TOO_LARGE` above it).
- No endpoint to remove the photo (`PATCH /users/me` with `imgUrl: ""` would
  store an empty string, which then breaks `GET /users/me/img`).
- `GET /users/me/img` needs the Bearer header, so the photo must be fetched as
  a blob to be shown.

## Decisions

- **Q1 → A:** UI only. Dialog, drag & drop, checks and preview work; Save and
  Remove send nothing; the current photo shows initials. Wiring waits for the
  backend (remove endpoint, type check) — project.md "Later".
- **Q2 → A:** "JPG, PNG or WebP, up to 1 MB", also checked in the browser.
- **Q3 → A:** one dialog whose content switches to the confirmation step;
  Cancel / Escape / scrim go back to the photo step; Remove closes.
- **Q4 → A:** "Remove photo" only when the session has an `imgUrl`.
- **Q5 → A:** `variant="danger"` (rose pill) added to `glass-button.tsx` as an
  EventHub addition (permission given).
- **Q6:** no cropping; the image is centre-cropped into the circle
  (`object-cover`).
- `glass-dialog` has no focus handling and doesn't make the page inert; our
  `ModalDialog` wrapper adds focus in on open / back on close, `#root` inert
  while open, and title / description wiring.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| add (CLI) | `src/components/ui/glass-dialog.tsx` | dialog |
| modify | `src/components/ui/glass-button.tsx` | `danger` variant |
| create | `src/components/ModalDialog.tsx` | glass-dialog + focus, inert page, labels |
| create | `src/features/profile/components/ProfileAvatar.tsx` | initials or chosen image, several sizes |
| create | `src/features/profile/components/ProfilePhotoDialog.tsx` | the dialog and its two steps |
| create | `src/features/profile/components/PhotoDropzone.tsx` | drag & drop, Browse files, hint, error |
| create | `src/features/profile/components/RemovePhotoConfirm.tsx` | confirmation step |
| create | `src/features/profile/hooks/useProfilePhotoDialog.ts` | step, chosen file, preview URL, reset on close |
| create | `src/features/profile/photo-file.ts` + test | allowed types, 1 MB, messages, size formatting |
| modify | `src/features/profile/components/ProfileHeader.tsx` | camera button opens the dialog; uses `ProfileAvatar` |
| modify | `project.md` | "Later": photo wiring + backend needs; §11 status |

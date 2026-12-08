# 024 — Change password

## Goal

"Update password" in the profile's Password card sends the current and new
password to `PATCH /users/me/password`. A wrong current password shows under
its field; success shows "Password updated." and clears both fields.

## Backend (checked)

`user/controller/UserController.java` (`modifyCurrentUserPassword`),
`user/dto/ModifyPasswordRequestDTO.java`, `UserService.modifyPassword`,
`common/exception/ErrorCode.java`, `GlobalExceptionHandler.java`:

- `{ currentPassword, newPassword }`, both `@NotBlank`, 8–255 → `204`.
- Wrong current password → `401 INVALID_CREDENTIALS`; the API client only
  refreshes on `INVALID_ACCESS_TOKEN` / `AUTHENTICATION_REQUIRED`, so it reaches
  the form as is.
- The same password again is accepted. Other sessions stay signed in
  (`AuthController.java` has `GET /auth/sessions` and
  `DELETE /auth/sessions/{id}`, not used).

## Decisions

- **Q1 → A:** no confirmation field; the eye toggle shows what was typed.
- **Q2 → A:** other devices stay signed in; backend follow-up (project.md "Later").
- Current password: required only, like login. A backend "too short" for it
  is shown as "Current password is incorrect."
- New password: 8–255 like registration, different from the current one.
- "Updating…" while sending; fields emptied (reset in an effect on
  `isSubmitSuccessful`) and "Password updated." until the next edit.
- A hidden `autocomplete="username"` field so password managers update the
  right saved password.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/features/profile/password-schema.ts` + test | rules mirroring the DTO |
| create | `src/features/profile/password-mappers.ts` + test | server errors → fields / form |
| create | `src/features/profile/hooks/usePasswordForm.ts` | form, submit, reset, status |
| modify | `src/types/user.ts` | `ChangePasswordRequest` |
| modify | `src/api/users.ts` + test | `changeCurrentUserPassword()` |
| modify | `src/api/users.integration.test.ts` | wrong / too short current password; change and back |
| modify | `src/features/profile/components/PasswordCard.tsx` | wiring, errors, status, username field |
| modify | `src/pages/ProfilePage.tsx` | passes the username |
| modify | `project.md` | §6, §11, Next, "Later" bullet |

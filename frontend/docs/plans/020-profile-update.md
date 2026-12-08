# 020 — Save the personal information form

## Goal

"Save changes" sends the edited fields to `PATCH /users/me`. Errors show
under the field they belong to, success shows a short confirmation, and the
header and top bar pick up the new name, username and email at once. Cancel
resets to the last saved values.

## Backend (checked)

`user/controller/UserController.java` (`PATCH /users/me`),
`user/dto/ModifyProfileRequestDTO.java`, `UserService.modifyProfileInfo`,
`common/exception/ErrorCode.java`, `GlobalExceptionHandler.java`, and a probe
with a throwaway account:

- `200` with the updated profile (`FullProfileInfoResponseDTO`, same as `GET`).
- `null` / missing = unchanged, so only changed fields are sent.
- Rules: email valid, ≤ 255 (trimmed + lower-cased by the backend);
  username 3–100 (not trimmed); name / surname ≤ 100; phone
  `^\+[1-9]\d{7,14}$`; aboutMe ≤ 1000, `""` clears it.
- Name / surname can be cleared with `""`. Phone can't: `""` → `400`.
- An empty email is accepted (`200`) and leaves an account that can't log in;
  the form requires an email.
- `409 USER_ALREADY_EXISTS` "Email already taken" / "Username already taken"
  (same wording as registration); `400 VALIDATION_ERROR` with field errors.
- Tokens identify the user by id, so a new email or username keeps the session.

## Decisions

- **Q1 → A:** emptying a saved phone shows "Your phone number can't be
  removed yet. Enter a new one instead." and sends nothing.
- **Q2 → A:** "Saving…" on the button while sending; "Changes saved." after a
  save and "No changes to save." when nothing differs, both next to the
  buttons until the next edit. No toast (no new dependency).
- **Q3 → A:** hint under Email: "You sign in with this email."
- The form is reset to the saved values in an effect on `isSubmitSuccessful`,
  as React Hook Form's docs advise (not inside the submit handler).
- Fields stay editable while saving (like the register form), so a server
  error can move focus to its field.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/features/profile/profile-schema.ts` + test | Zod rules mirroring `ModifyProfileRequestDTO` |
| create | `src/features/profile/profile-mappers.ts` + test | changed fields only, phone removal, server errors, session user |
| create | `src/features/profile/hooks/useProfileForm.ts` | form setup, submit, session update, reset |
| modify | `src/types/user.ts` | `UpdateProfileRequest` |
| modify | `src/api/users.ts` + test | `updateCurrentUserProfile()` |
| modify | `src/api/users.integration.test.ts` | real round trip; bad phone → phone field error |
| modify | `src/lib/session-store.ts` + test | `updateSessionUser()` |
| modify | `src/features/profile/components/PersonalInfoCard.tsx` | form hook, errors, status |
| modify | `project.md` | §10 decision, §11 status |

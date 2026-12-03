# 002 — Register page (UI + client-side validation)

## Goal

Replace the `/register` placeholder with the layout from
`docs/design/references/register-page.png`: intro column on the left, glass
form card on the right. Fields are validated on the client with custom inline
error messages (no browser validation bubbles). No API call yet.

## Decisions

- Fields: email, username, name (optional), surname (optional), password,
  confirm password. No terms checkbox, no phone.
- Validation rules mirror `../backend/src/main/java/com/eventhub/eventapp/auth/dto/RegisterRequestDTO.java`
  (email ≤ 255, username 3–100, name/surname ≤ 100, password 8–255).
- Form library: React Hook Form + Zod + `@hookform/resolvers` (approved).
- `GlowBackground` gets a `variant` prop: `home` (current) and `auth`
  (used by register, later login).

## Files

| Action | Path | Reason |
| --- | --- | --- |
| add (CLI) | `src/components/ui/glass-input.tsx` | glass text input |
| modify | `src/components/GlowBackground.tsx` | `variant` prop with auth palette |
| create | `src/components/AuthHeader.tsx` | logo + "Back to home", reusable on login |
| create | `src/components/FormField.tsx` | label, hint, error message + aria wiring |
| create | `src/components/PasswordInput.tsx` | GlassInput + show/hide toggle |
| create | `src/features/register/register-schema.ts` | Zod schema + form types |
| create | `src/features/register/components/RegisterIntro.tsx` | left column |
| create | `src/features/register/components/RegisterForm.tsx` | form card |
| modify | `src/pages/RegisterPage.tsx` | page composition |

## How to verify

- `/register` matches the reference layout; columns stack below `lg`.
- Submit empty form → inline errors under required fields, focus moves to the first invalid field.
- Errors update as you type once a field was touched; mismatched passwords show an error on "Confirm password".
- Eye button toggles password visibility; tab order is sensible.

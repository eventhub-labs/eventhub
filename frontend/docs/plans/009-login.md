# 009 — Login

## Goal

Wire the login form to `POST /auth/login`: on success store the session
(same as register) and go to `/dashboard`; wrong credentials, validation
and network errors are shown in the form; "Logging in…" while pending.

## Decisions

- Wrong credentials (`401 INVALID_CREDENTIALS`, same for unknown email and
  wrong password): our own text "Wrong email or password." above the button;
  email kept, password cleared and focused.
- Network / generic messages move to `src/lib/error-messages.ts`, shared by
  register, logout and login.
- Login form values already match the request (`{ email, password }`), so
  no request mapper.
- Out of scope: redirecting signed-in users away from `/login` / `/register`;
  return-to-page after login.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `src/types/auth.ts` | `LoginRequest`, `LoginResponse` |
| modify | `src/api/auth.ts` | `loginUser()` |
| create | `src/features/login/login-mappers.ts` | `getLoginServerErrors()` |
| create | `src/features/login/hooks/useLoginForm.ts` | form, submit, wrong-credentials handling, navigate |
| modify | `src/features/login/components/LoginForm.tsx` | hook, pending button, `FormError` |
| create | `src/lib/error-messages.ts` | shared messages |
| modify | `src/features/register/register-mappers.ts` | shared messages |
| modify | `src/features/auth/hooks/useLogout.ts` | shared message |
| create | `src/features/login/login-mappers.test.ts` | mapping tests |
| modify | `src/api/auth.test.ts` | `loginUser` tests |

## API (verified in `../backend/src/main/java/com/eventhub/eventapp/`)

- `POST /auth/login` — `auth/controller/AuthController.java`, `auth/dto/LoginRequestDTO.java`, `auth/dto/LoginResponseDTO.java`, `auth/service/AuthService.java`, `common/exception/GlobalExceptionHandler.java`
- Live: wrong password / unknown email → `401 INVALID_CREDENTIALS`; bad input → `400 VALIDATION_ERROR`

## How to verify

1. Wrong password → "Wrong email or password.", password cleared + focused, email kept.
2. Correct password → "Logging in…" → `/dashboard`; `refreshToken` cookie set.
3. Reload `/dashboard` → still signed in.
4. Offline submit → network message, button enabled again.
5. Register and logout still show their network messages.

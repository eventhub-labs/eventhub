# 003 — Login page + auth page transition

## Goal

Build `/login` from `docs/design/references/login-page.png`: "Welcome back."
intro on the left, glass form card (email, password) on the right, with
client-side validation like the register page. No API call yet. Add a
blur-in enter animation for the auth pages.

## Decisions

- No "Forgot password?" link: backend has no reset endpoint
  (`../backend/src/main/java/com/eventhub/eventapp/auth/controller/AuthController.java`).
- No "Keep me logged in": `LoginRequestDTO` only takes email + password.
- Login and register share `GlowBackground variant="auth"`.
- Shared shell extracted to `AuthLayout` (`intro` + `form` slots); register uses it too.
- Validation mirrors `../backend/src/main/java/com/eventhub/eventapp/auth/dto/LoginRequestDTO.java`
  (email required, valid, ≤ 255; password required, no length rule).
- Transition: `blur-in` keyframes in `src/index.css` (`animate-blur-in`),
  applied to the intro and form columns in `AuthLayout`, motion-safe only.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/components/AuthLayout.tsx` | shared auth page shell + enter animation |
| create | `src/features/login/login-schema.ts` | Zod schema |
| create | `src/features/login/components/LoginIntro.tsx` | left column |
| create | `src/features/login/components/LoginForm.tsx` | form card |
| modify | `src/pages/LoginPage.tsx` | page composition |
| modify | `src/pages/RegisterPage.tsx` | use `AuthLayout` |
| modify | `src/index.css` | `blur-in` animation token |

## How to verify

- `/login` matches the reference; stacks below `lg`.
- Empty submit → "Email is required", "Password is required".
- Switching login ↔ register: header and background stay, columns blur in (form slightly after intro).
- With OS "reduce motion" on, pages appear without animation.
- After the animation, the form card still blurs the background (glass intact).

## Update — glass-safe blur-in

`filter`/`opacity` on the animated wrapper stopped the glass inside from
blurring the background (during and, with `both` fill, after the animation).
Replaced with `<BlurIn>` (`src/components/BlurIn.tsx`): content only slides
(`transform`), and a `backdrop-filter` veil on top animates 16px → 0 blur.
Used by `AuthLayout` and `WelcomePage`. No fade-in any more.

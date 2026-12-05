# 005 — Function tests for the register feature

## Goal

Unit-test the register feature's functions with Vitest in plain Node: the
validation schema, the form → request and error-mapping logic, and
`registerUser()`. No UI rendering.

## Decisions

- Only `vitest` is added (dev). No jsdom / Testing Library: Node already has
  `fetch`, `Response` and `atob`.
- Request building and server-error mapping move out of `useRegisterForm.ts`
  into a pure `register-mappers.ts` so they can be imported without React.
  Behaviour is unchanged.
- The backend is faked by stubbing global `fetch`; the real `http.ts` →
  `auth.ts` → session-store chain runs.
- Scope: register functions only. Session-layer tests (`refreshSession`,
  `apiRequest`, `requireSession`, session store) are a separate task.
- Placeholder (`it.todo`) for a future test against the running backend that
  registers a user and deletes it afterwards — blocked until the backend
  exposes `DELETE /users/me` (commented out in `UserController.java`).
- `pnpm test` added to the CLAUDE.md verify step and command list.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `package.json` (+ lockfile) | `vitest` + `test` / `test:watch` scripts |
| modify | `vite.config.ts` | `test` block: fixed `VITE_API_URL`, `unstubGlobals` |
| create | `src/features/register/register-mappers.ts` | `toRegisterRequest()`, `getRegisterServerErrors()` |
| modify | `src/features/register/hooks/useRegisterForm.ts` | use the mappers |
| modify | `src/features/register/register-schema.ts` | export `RegisterFormOutput` |
| create | `src/features/register/register-schema.test.ts` | schema rules |
| create | `src/features/register/register-mappers.test.ts` | request + error mapping |
| create | `src/api/auth.test.ts` | `registerUser()` with stubbed `fetch` |
| modify | `project.md` | Testing row, decision log |
| modify | `CLAUDE.md` | `pnpm test` in verify step + commands |

## How to verify

- `pnpm test` passes; `pnpm typecheck`, `pnpm lint`, `pnpm build` still pass.
- Temporarily set `PASSWORD_MIN_LENGTH` to 10 → schema tests fail.
- `/register` with a taken email still shows the error under Email.
